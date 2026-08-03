"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildMirrorPayload = buildMirrorPayload;
exports.buildMirrorCheckoutUrl = buildMirrorCheckoutUrl;
const crypto_1 = require("./crypto");
function ensureHttpsUrl(value, field) {
    let parsed;
    try {
        parsed = new URL(value);
    }
    catch {
        throw new Error(`${field} must be a valid URL`);
    }
    if (parsed.protocol !== "https:") {
        throw new Error(`${field} must use https`);
    }
}
function buildMirrorPayload(input) {
    ensureHttpsUrl(input.thanksPage, "thanksPage");
    ensureHttpsUrl(input.cancelUrl, "cancelUrl");
    if (!input.callbackSecret?.trim())
        throw new Error("callbackSecret is required");
    if (!input.token?.trim())
        throw new Error("token is required");
    if (!input.clientEmail?.trim())
        throw new Error("clientEmail is required");
    const encryptedClientEmail = (0, crypto_1.encryptClientEmail)(input.clientEmail.trim(), input.token.trim());
    const payload = {
        THANKS_PAGE: input.thanksPage.trim(),
        CANCEL_URL: input.cancelUrl.trim(),
        MIRROR_PAGE_CALLBACK_SECRET: input.callbackSecret.trim(),
        TOKEN: input.token.trim(),
        CLIENT_EMAIL: encryptedClientEmail
    };
    return {
        payload,
        payloadBase64Url: (0, crypto_1.encodePayloadBase64Url)(payload)
    };
}
function buildMirrorCheckoutUrl(payBaseUrl, productId, payloadBase64Url) {
    if (!payBaseUrl?.trim())
        throw new Error("payBaseUrl is required");
    if (!productId?.trim())
        throw new Error("productId is required");
    if (!payloadBase64Url?.trim())
        throw new Error("payloadBase64Url is required");
    const base = payBaseUrl.replace(/\/+$/, "");
    return `${base}/checkout/${encodeURIComponent(productId)}?payload=${encodeURIComponent(payloadBase64Url)}`;
}
