import crypto from "crypto";

function toBase64Url(buffer: Buffer): string {
  return buffer
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function fromUtf8(input: string): Buffer {
  return Buffer.from(input, "utf8");
}

function deriveAesKeyFromToken(token: string): Buffer {
  return crypto.createHash("sha256").update(token, "utf8").digest();
}

export function encryptClientEmail(clientEmail: string, token: string): string {
  if (!clientEmail || !token) {
    throw new Error("clientEmail and token are required");
  }

  const key = deriveAesKeyFromToken(token);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(fromUtf8(clientEmail)), cipher.final()]);
  const tag = cipher.getAuthTag();
  return toBase64Url(Buffer.concat([iv, encrypted, tag]));
}

export function encodePayloadBase64Url(payload: object): string {
  return toBase64Url(Buffer.from(JSON.stringify(payload), "utf8"));
}
