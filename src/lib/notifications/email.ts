import { Resend } from "resend";
import { BUSINESS_STATUS_LABELS } from "@/lib/utils";
import type { BusinessStatus } from "@/types/database";

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getAppBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "") ||
    "http://localhost:3000"
  );
}

function wrapEmailLayout(title: string, bodyHtml: string, ctaLabel?: string, ctaHref?: string) {
  const ctaBlock =
    ctaLabel && ctaHref
      ? `<p style="margin:24px 0 0;">
           <a href="${escapeHtml(ctaHref)}" style="display:inline-block;background:#1F6E55;color:#FFFFFF;text-decoration:none;font-weight:600;font-size:14px;padding:12px 22px;border-radius:12px;">
             ${escapeHtml(ctaLabel)}
           </a>
         </p>`
      : "";

  return `<!DOCTYPE html>
<html lang="id">
<body style="margin:0;padding:24px;background:#F7FAF8;font-family:Arial,Helvetica,sans-serif;color:#1E293B;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden;">
    <tr>
      <td style="background:#1F6E55;padding:18px 24px;color:#FFFFFF;">
        <p style="margin:0;font-size:12px;opacity:0.9;">PCNU &amp; LPNU Kabupaten Sidoarjo</p>
        <h1 style="margin:4px 0 0;font-size:18px;">Peta Perekonomian NU Sidoarjo</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;font-size:14px;line-height:1.6;color:#475569;">
        <h2 style="margin:0 0 12px;font-size:16px;color:#1E293B;">${escapeHtml(title)}</h2>
        ${bodyHtml}
        ${ctaBlock}
      </td>
    </tr>
    <tr>
      <td style="padding:16px 24px;background:#EDF6F2;font-size:12px;color:#475569;">
        Email ini dikirim otomatis oleh sistem Peta Perekonomian NU Sidoarjo. Mohon tidak membalas langsung ke alamat ini.
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ sent: boolean; skipped?: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey || apiKey.includes("isi-api-key-resend")) {
    return { sent: false, skipped: true };
  }

  const from =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "Peta Perekonomian NU Sidoarjo <onboarding@resend.dev>";

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to: params.to,
      subject: params.subject,
      html: params.html,
    });

    if (error) {
      return { sent: false, error: error.message };
    }
    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : "Gagal mengirim email.",
    };
  }
}

export function buildSubmissionReceivedEmail(
  ownerName: string,
  businessName: string
) {
  const baseUrl = getAppBaseUrl();
  const safeOwner = escapeHtml(ownerName);
  const safeBiz = escapeHtml(businessName);

  return {
    subject: `Pengajuan Usaha "${businessName}" Berhasil Diterima`,
    html: wrapEmailLayout(
      "Pengajuan Usaha Sedang Menunggu Verifikasi",
      `<p>Assalamualaikum <strong>${safeOwner}</strong>,</p>
       <p>Pengajuan data usaha <strong>${safeBiz}</strong> telah kami terima dan saat ini berstatus <strong>Menunggu Verifikasi</strong>.</p>
       <p>Tim Admin LPNU Kabupaten Sidoarjo akan memeriksa kelengkapan informasi dan titik koordinat peta sebelum usaha Anda ditayangkan secara publik.</p>`,
      "Pantau Status Usaha",
      `${baseUrl}/dashboard/usaha`
    ),
  };
}

export function buildVerificationStatusEmail(params: {
  ownerName: string;
  businessName: string;
  businessId: string;
  status: BusinessStatus;
  note?: string | null;
}) {
  const baseUrl = getAppBaseUrl();
  const safeOwner = escapeHtml(params.ownerName);
  const safeBiz = escapeHtml(params.businessName);
  const statusLabel = BUSINESS_STATUS_LABELS[params.status];
  const noteBlock = params.note
    ? `<div style="margin:14px 0;padding:12px 14px;border-left:4px solid #1F6E55;background:#EDF6F2;border-radius:8px;color:#1E293B;">
         <strong>Catatan Admin:</strong><br/>${escapeHtml(params.note)}
       </div>`
    : "";

  const targetUrl =
    params.status === "APPROVED"
      ? `${baseUrl}/usaha/${params.businessId}`
      : `${baseUrl}/dashboard/usaha`;

  const ctaLabel =
    params.status === "APPROVED"
      ? "Lihat Halaman Usaha"
      : params.status === "REVISION"
      ? "Perbaiki Pengajuan Sekarang"
      : "Buka Dashboard Usaha";

  return {
    subject: `Pembaruan Status Usaha "${params.businessName}": ${statusLabel}`,
    html: wrapEmailLayout(
      `Status Usaha: ${statusLabel}`,
      `<p>Assalamualaikum <strong>${safeOwner}</strong>,</p>
       <p>Status verifikasi untuk usaha <strong>${safeBiz}</strong> kini diperbarui menjadi <strong>${escapeHtml(
         statusLabel
       )}</strong>.</p>
       ${noteBlock}`,
      ctaLabel,
      targetUrl
    ),
  };
}

export function buildNewChatEmail(params: {
  recipientName: string;
  senderName: string;
  businessName: string;
  messagePreview: string;
  targetPath: string;
}) {
  const baseUrl = getAppBaseUrl();
  return {
    subject: `Pesan Baru Terkait "${params.businessName}"`,
    html: wrapEmailLayout(
      "Ada Pesan Masuk Baru untuk Anda",
      `<p>Assalamualaikum <strong>${escapeHtml(params.recipientName)}</strong>,</p>
       <p><strong>${escapeHtml(
         params.senderName
       )}</strong> mengirimkan pesan baru terkait usaha <strong>${escapeHtml(
         params.businessName
       )}</strong>:</p>
       <div style="margin:14px 0;padding:12px 14px;border-left:4px solid #4A8B71;background:#F7FAF8;border-radius:8px;color:#1E293B;">
         "${escapeHtml(params.messagePreview)}"
       </div>`,
      "Balas Pesan Sekarang",
      `${baseUrl}${params.targetPath}`
    ),
  };
}
