"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildCallbackSignature = buildCallbackSignature;
exports.verifyCallbackSignature = verifyCallbackSignature;
const crypto_1 = __importDefault(require("crypto"));
function stableQueryWithoutSignature(input) {
    const pairs = [];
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
function buildCallbackSignature(searchParams, callbackSecret) {
    const canonical = stableQueryWithoutSignature(searchParams);
    return crypto_1.default.createHmac("sha256", callbackSecret).update(canonical, "utf8").digest("hex");
}
function verifyCallbackSignature(urlOrQuery, callbackSecret) {
    if (!callbackSecret?.trim())
        return false;
    const source = urlOrQuery.startsWith("http") ? new URL(urlOrQuery).searchParams : new URLSearchParams(urlOrQuery);
    const signature = source.get("signature");
    if (!signature)
        return false;
    const expected = buildCallbackSignature(source, callbackSecret.trim());
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(signature, "utf8");
    if (a.length !== b.length)
        return false;
    return crypto_1.default.timingSafeEqual(a, b);
}
