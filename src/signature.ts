import crypto from "crypto";

function stableQueryWithoutSignature(input: URLSearchParams): string {
  const pairs: string[] = [];
  const keys = Array.from(new Set(Array.from(input.keys())))
    .filter((key) => key !== "signature")
    .sort();

  for (const key of keys) {
    const values = input.getAll(key).sort();
    for (const value of values) {
      pairs.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
    }
  }

  return pairs.join("&");
}

export function buildCallbackSignature(searchParams: URLSearchParams, callbackSecret: string): string {
  const canonical = stableQueryWithoutSignature(searchParams);
  return crypto.createHmac("sha256", callbackSecret).update(canonical, "utf8").digest("hex");
}

export function verifyCallbackSignature(urlOrQuery: string, callbackSecret: string): boolean {
  if (!callbackSecret?.trim()) return false;
  const source = urlOrQuery.startsWith("http") ? new URL(urlOrQuery).searchParams : new URLSearchParams(urlOrQuery);
  const signature = source.get("signature");
  if (!signature) return false;

  const expected = buildCallbackSignature(source, callbackSecret.trim());
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
