"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.encryptClientEmail = encryptClientEmail;
exports.encodePayloadBase64Url = encodePayloadBase64Url;
const crypto_1 = __importDefault(require("crypto"));
function toBase64Url(buffer) {
    return buffer
        .toString("base64")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/g, "");
}
function fromUtf8(input) {
    return Buffer.from(input, "utf8");
}
function deriveAesKeyFromToken(token) {
    return crypto_1.default.createHash("sha256").update(token, "utf8").digest();
}
function encryptClientEmail(clientEmail, token) {
    if (!clientEmail || !token) {
        throw new Error("clientEmail and token are required");
    }
    const key = deriveAesKeyFromToken(token);
    const iv = crypto_1.default.randomBytes(12);
    const cipher = crypto_1.default.createCipheriv("aes-256-gcm", key, iv);
    const encrypted = Buffer.concat([cipher.update(fromUtf8(clientEmail)), cipher.final()]);
    const tag = cipher.getAuthTag();
    return toBase64Url(Buffer.concat([iv, encrypted, tag]));
}
function encodePayloadBase64Url(payload) {
    return toBase64Url(Buffer.from(JSON.stringify(payload), "utf8"));
}
