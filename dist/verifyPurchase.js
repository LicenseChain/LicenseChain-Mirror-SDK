"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyPurchase = verifyPurchase;
async function verifyPurchase(input) {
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
    const data = (await res.json());
    if (!res.ok) {
        const message = data.error ?? `Request failed with ${res.status}`;
        throw new Error(message);
    }
    return data;
}
