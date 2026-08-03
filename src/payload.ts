import { BuiltMirrorPayload, MirrorPayloadInput } from "./types";
import { encodePayloadBase64Url, encryptClientEmail } from "./crypto";

function ensureHttpsUrl(value: string, field: string): void {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`${field} must be a valid URL`);
  }
  if (parsed.protocol !== "https:") {
    throw new Error(`${field} must use https`);
  }
}

export function buildMirrorPayload(input: MirrorPayloadInput): BuiltMirrorPayload {
  ensureHttpsUrl(input.thanksPage, "thanksPage");
  ensureHttpsUrl(input.cancelUrl, "cancelUrl");
  if (!input.callbackSecret?.trim()) throw new Error("callbackSecret is required");
  if (!input.token?.trim()) throw new Error("token is required");
  if (!input.clientEmail?.trim()) throw new Error("clientEmail is required");

  const encryptedClientEmail = encryptClientEmail(input.clientEmail.trim(), input.token.trim());
  const payload = {
    THANKS_PAGE: input.thanksPage.trim(),
    CANCEL_URL: input.cancelUrl.trim(),
    MIRROR_PAGE_CALLBACK_SECRET: input.callbackSecret.trim(),
    TOKEN: input.token.trim(),
    CLIENT_EMAIL: encryptedClientEmail
  };

  return {
    payload,
    payloadBase64Url: encodePayloadBase64Url(payload)
  };
}

export function buildMirrorCheckoutUrl(payBaseUrl: string, productId: string, payloadBase64Url: string): string {
  if (!payBaseUrl?.trim()) throw new Error("payBaseUrl is required");
  if (!productId?.trim()) throw new Error("productId is required");
  if (!payloadBase64Url?.trim()) throw new Error("payloadBase64Url is required");

  const base = payBaseUrl.replace(/\/+$/, "");
  return `${base}/checkout/${encodeURIComponent(productId)}?payload=${encodeURIComponent(payloadBase64Url)}`;
}
