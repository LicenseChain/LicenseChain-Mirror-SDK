import { VerifyPurchaseInput, VerifyPurchaseResult } from "./types";

export async function verifyPurchase(input: VerifyPurchaseInput): Promise<VerifyPurchaseResult> {
  const fetchFn = input.fetchImpl ?? fetch;
  if (!fetchFn) {
    throw new Error("No fetch implementation available");
  }

  const apiBase = input.apiBaseUrl.replace(/\/+$/, "");
  const res = await fetchFn(`${apiBase}/api/checkout/mirror/validate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      license: input.license,
      email: input.email
    })
  });

  const data = (await res.json()) as VerifyPurchaseResult | { error?: string };
  if (!res.ok) {
    const message = (data as { error?: string }).error ?? `Request failed with ${res.status}`;
    throw new Error(message);
  }

  return data as VerifyPurchaseResult;
}
