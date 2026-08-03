/**
 * This example builds the mirror payload and checkout URL only.
 * In production, your seller backend may reject checkout first (403, etc.) —
 * surface upstreamMessage; see docs/INTEGRATION.md and https://docs.licensechain.app/guides/mirror-sdk/.
 */
import {
  buildMirrorPayload,
  buildMirrorCheckoutUrl,
  verifyCallbackSignature,
  verifyPurchase
} from "@licensechain/mirror-sdk";

const PRODUCT_ID = "YOUR_PRODUCT_ID";
const TOKEN = "order_12345_token";
const CLIENT_EMAIL = "buyer@example.com";
const CALLBACK_SECRET = process.env.MIRROR_CALLBACK_SECRET;

const { payloadBase64Url } = buildMirrorPayload({
  thanksPage: "https://seller.example.com/thanks",
  cancelUrl: "https://seller.example.com/cancel",
  callbackSecret: CALLBACK_SECRET,
  token: TOKEN,
  clientEmail: CLIENT_EMAIL
});

const checkoutUrl = buildMirrorCheckoutUrl(
  "https://pay.licensechain.app",
  PRODUCT_ID,
  payloadBase64Url
);

console.log("Redirect user to:", checkoutUrl);

const callbackUrl = "https://seller.example.com/thanks?status=successful&LCG=LC-XXXX-XXXX&signature=YOUR_SIGNATURE";
const signatureOk = verifyCallbackSignature(callbackUrl, CALLBACK_SECRET);
console.log("signatureOk:", signatureOk);

if (signatureOk) {
  const result = await verifyPurchase({
    apiBaseUrl: "https://pay.licensechain.app",
    license: "LC-XXXX-XXXX",
    email: CLIENT_EMAIL
  });
  console.log("verifyPurchase:", result);
}
