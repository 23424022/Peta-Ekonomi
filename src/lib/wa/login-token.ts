import crypto from "node:crypto";

const DEFAULT_TTL_SECONDS = 60 * 60; // 60 menit

function getWaLoginSigningSecret(): string {
  return (
    process.env.WA_WEBHOOK_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    ""
  );
}

function signPayload(payloadB64: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(payloadB64)
    .digest("base64url");
}

/**
 * Membuat token login WhatsApp bertanda-tangan HMAC-SHA256 yang berlaku 60 menit
 * dan aman terhadap preview link / ketuk ganda sebelum ditukar sesi di POST /auth/wa-login.
 */
export function createWaLoginToken(
  userId: string,
  ttlSeconds = DEFAULT_TTL_SECONDS
): string | null {
  const cleanUid = userId.trim();
  const secret = getWaLoginSigningSecret();
  if (!cleanUid || !secret) return null;

  const payload = {
    uid: cleanUid,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sigB64 = signPayload(payloadB64, secret);
  return `${payloadB64}.${sigB64}`;
}

export function verifyWaLoginToken(token: string): { userId: string } | null {
  const secret = getWaLoginSigningSecret();
  if (!secret || !token) return null;

  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0 || dotIdx >= token.length - 1) return null;

  const payloadB64 = token.slice(0, dotIdx);
  const sigB64 = token.slice(dotIdx + 1);
  if (!payloadB64 || !sigB64) return null;

  const expectedSigB64 = signPayload(payloadB64, secret);
  const sigBuf = Buffer.from(sigB64, "utf8");
  const expectedBuf = Buffer.from(expectedSigB64, "utf8");
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const raw = Buffer.from(payloadB64, "base64url").toString("utf8");
    const parsed = JSON.parse(raw) as { uid?: unknown; exp?: unknown };
    if (
      typeof parsed.uid !== "string" ||
      parsed.uid.trim().length === 0 ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    if (parsed.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }
    return { userId: parsed.uid };
  } catch {
    return null;
  }
}
