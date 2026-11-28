import { deflateRawSync } from "node:zlib";

export type TabularCell = string | number | boolean | null | undefined;

export interface XlsxExportOptions {
  title?: string;
  subtitle?: string;
  centerColumns?: number[];
  rightColumns?: number[];
  minColWidths?: Record<number, number>;
  maxColWidths?: Record<number, number>;
}

function stringifyCell(value: TabularCell): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "Ya" : "Tidak";
  return String(value);
}

/**
 * Membangun file CSV sesuai RFC 4180 dengan UTF-8 BOM agar karakter Indonesia & Excel terbaca sempurna.
 */
export function buildCsvWithBom(
  headers: readonly string[],
  rows: readonly (readonly TabularCell[])[]
): Buffer {
  const escapeCsvCell = (raw: TabularCell): string => {
    const str = stringifyCell(raw);
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) => row.map(escapeCsvCell).join(",")),
  ];

  return Buffer.from("\uFEFF" + lines.join("\r\n"), "utf8");
}

function escapeXml(text: string): string {
  return text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toExcelColName(colIndexZeroBased: number): string {
  let n = colIndexZeroBased + 1;
  let result = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface ZipEntryInput {
  name: string;
  content: Buffer;
}

function createZipArchive(entries: readonly ZipEntryInput[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const uncompressed = entry.content;
    const compressed = deflateRawSync(uncompressed);
    const checksum = crc32(uncompressed);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(uncompressed.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, compressed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(uncompressed.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDirectory = Buffer.concat(centralParts);
  const endRecord = Buffer.alloc(22);
  endRecord.writeUInt32LE(0x06054b50, 0);
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(entries.length, 8);
  endRecord.writeUInt16LE(entries.length, 10);
  endRecord.writeUInt32LE(centralDirectory.length, 12);
  endRecord.writeUInt32LE(offset, 16);
  endRecord.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDirectory, endRecord]);
}

function buildInlineStringCell(ref: string, value: string, styleIdx: number): string {
  const escaped = escapeXml(value);
  return `<c r="${ref}" t="inlineStr" s="${styleIdx}"><is><t xml:space="preserve">${escaped}</t></is></c>`;
}

/**
 * Membangun file Excel (.xlsx) OOXML rapi lengkap dengan kop laporan, auto-fit lebar kolom,
 * border halus, zebra striping, wrap text, filter otomatis, dan header beku.
 */
export function buildSimpleXlsx(
  sheetName: string,
  headers: readonly string[],
  rows: readonly (readonly TabularCell[])[],
  options?: XlsxExportOptions
): Buffer {
  const safeSheetName = escapeXml(
    (sheetName.trim() || "Data").replace(/[\\/?*[\]:]/g, "").slice(0, 31)
  );

  const colCount = Math.max(headers.length, 1);
  const lastColName = toExcelColName(colCount - 1);
  const hasTitleBlock = Boolean(options?.title?.trim());
  const centerSet = new Set(options?.centerColumns ?? []);
  const rightSet = new Set(options?.rightColumns ?? []);

  // Hitung lebar kolom otomatis yang proporsional
  const colWidths: number[] = [];
  for (let c = 0; c < headers.length; c++) {
    const headerLen = headers[c].length + 5; // sisakan ruang panah AutoFilter
    let maxDataLen = 0;
    for (const row of rows) {
      const text = stringifyCell(row[c]);
      const longestLine = text
        .split(/\r?\n/)
        .reduce((acc, part) => Math.max(acc, part.length), 0);
      if (longestLine > maxDataLen) {
        maxDataLen = longestLine;
      }
    }
    const minW = options?.minColWidths?.[c] ?? 10;
    const maxW = options?.maxColWidths?.[c] ?? 38;
    const computed = Math.max(headerLen, maxDataLen + 3, minW);
    colWidths.push(Math.min(maxW, computed));
  }

  const colsXml =
    colWidths.length > 0
      ? `<cols>${colWidths
          .map(
            (w, idx) =>
              `<col min="${idx + 1}" max="${idx + 1}" width="${w.toFixed(1)}" customWidth="1"/>`
          )
          .join("")}</cols>`
      : "";

  const rowXmlParts: string[] = [];
  const mergeRefs: string[] = [];
  let rowCursor = 1;

  if (hasTitleBlock) {
    const titleCells = Array.from({ length: colCount }, (_, c) => {
      const ref = `${toExcelColName(c)}${rowCursor}`;
      return c === 0
        ? buildInlineStringCell(ref, options!.title!.trim(), 8)
        : `<c r="${ref}" s="8"/>`;
    }).join("");
    rowXmlParts.push(
      `<row r="${rowCursor}" ht="28" customHeight="1">${titleCells}</row>`
    );
    if (colCount > 1) {
      mergeRefs.push(`A${rowCursor}:${lastColName}${rowCursor}`);
    }
    rowCursor++;

    const subtitleText =
      options?.subtitle?.trim() || "Laporan Peta Perekonomian NU Sidoarjo";
    const subCells = Array.from({ length: colCount }, (_, c) => {
      const ref = `${toExcelColName(c)}${rowCursor}`;
      return c === 0
        ? buildInlineStringCell(ref, subtitleText, 9)
        : `<c r="${ref}" s="9"/>`;
    }).join("");
    rowXmlParts.push(
      `<row r="${rowCursor}" ht="20" customHeight="1">${subCells}</row>`
    );
    if (colCount > 1) {
      mergeRefs.push(`A${rowCursor}:${lastColName}${rowCursor}`);
    }
    rowCursor++;

    // Baris pemisah tipis antara kop dan tabel
    rowXmlParts.push(`<row r="${rowCursor}" ht="10" customHeight="1"/>`);
    rowCursor++;
  }

  const headerRowNumber = rowCursor;
  const headerCellsXml = headers
    .map((label, cIdx) =>
      buildInlineStringCell(`${toExcelColName(cIdx)}${headerRowNumber}`, label, 1)
    )
    .join("");
  rowXmlParts.push(
    `<row r="${headerRowNumber}" ht="28" customHeight="1">${headerCellsXml}</row>`
  );
  rowCursor++;

  rows.forEach((cells, rIdx) => {
    const currentRowNum = rowCursor;
    const isOdd = rIdx % 2 === 1;
    let maxLines = 1;

    const cellXml = headers
      .map((_, cIdx) => {
        const val = cells[cIdx];
        const ref = `${toExcelColName(cIdx)}${currentRowNum}`;

        let styleIdx = isOdd ? 3 : 2;
        if (centerSet.has(cIdx)) {
          styleIdx = isOdd ? 5 : 4;
        } else if (rightSet.has(cIdx)) {
          styleIdx = isOdd ? 7 : 6;
        }

        if (typeof val === "number" && Number.isFinite(val)) {
          return `<c r="${ref}" s="${styleIdx}"><v>${val}</v></c>`;
        }

        const text = stringifyCell(val);
        const colW = colWidths[cIdx] ?? 18;
        const effectiveCharsPerLine = Math.max(8, Math.floor(colW - 3));
        const wrappedLines = text
          .split(/\r?\n/)
          .reduce(
            (sum, part) =>
              sum + Math.max(1, Math.ceil(part.length / effectiveCharsPerLine)),
            0
          );
        if (wrappedLines > maxLines) maxLines = wrappedLines;

        return buildInlineStringCell(ref, text, styleIdx);
      })
      .join("");

    const rowHeight = Math.max(22, Math.min(96, maxLines * 15 + 7));
    rowXmlParts.push(
      `<row r="${currentRowNum}" ht="${rowHeight}" customHeight="1">${cellXml}</row>`
    );
    rowCursor++;
  });

  const lastDataRowNumber =
    rows.length > 0 ? headerRowNumber + rows.length : headerRowNumber;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="${safeSheetName}" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="4">
    <font><sz val="10.5"/><color rgb="FF1E293B"/><name val="Calibri"/></font>
    <font><b/><sz val="10.5"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="13"/><color rgb="FF143E31"/><name val="Calibri"/></font>
    <font><i/><sz val="9.5"/><color rgb="FF475569"/><name val="Calibri"/></font>
  </fonts>
  <fills count="5">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF143E31"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF4F9F6"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFEDF5F1"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="4">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border><left style="thin"><color rgb="FFD5E2DC"/></left><right style="thin"><color rgb="FFD5E2DC"/></right><top style="thin"><color rgb="FFD5E2DC"/></top><bottom style="thin"><color rgb="FFD5E2DC"/></bottom><diagonal/></border>
    <border><left style="thin"><color rgb="FF0E2D23"/></left><right style="thin"><color rgb="FF0E2D23"/></right><top style="thin"><color rgb="FF0E2D23"/></top><bottom style="thin"><color rgb="FF0E2D23"/></bottom><diagonal/></border>
    <border><left/><right/><top/><bottom style="medium"><color rgb="FF1F6E55"/></bottom><diagonal/></border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="10">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="2" fillId="4" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="4" borderId="3" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
  </cellXfs>
</styleSheet>`;

  const mergeCellsXml =
    mergeRefs.length > 0
      ? `<mergeCells count="${mergeRefs.length}">${mergeRefs
          .map((ref) => `<mergeCell ref="${ref}"/>`)
          .join("")}</mergeCells>`
      : "";

  const autoFilterXml =
    headers.length > 0
      ? `<autoFilter ref="A${headerRowNumber}:${lastColName}${lastDataRowNumber}"/>`
      : "";

  const freezeTopCell = `A${headerRowNumber + 1}`;
  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>
  <sheetViews>
    <sheetView workbookViewId="0">
      <pane ySplit="${headerRowNumber}" topLeftCell="${freezeTopCell}" activePane="bottomLeft" state="frozen"/>
    </sheetView>
  </sheetViews>
  <sheetFormatPr defaultRowHeight="22"/>
  ${colsXml}
  <sheetData>${rowXmlParts.join("")}</sheetData>
  ${mergeCellsXml}
  ${autoFilterXml}
  <pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/>
</worksheet>`;

  return createZipArchive([
    { name: "[Content_Types].xml", content: Buffer.from(contentTypesXml, "utf8") },
    { name: "_rels/.rels", content: Buffer.from(rootRelsXml, "utf8") },
    { name: "xl/workbook.xml", content: Buffer.from(workbookXml, "utf8") },
    { name: "xl/_rels/workbook.xml.rels", content: Buffer.from(workbookRelsXml, "utf8") },
    { name: "xl/styles.xml", content: Buffer.from(stylesXml, "utf8") },
    { name: "xl/worksheets/sheet1.xml", content: Buffer.from(sheetXml, "utf8") },
  ]);
}
