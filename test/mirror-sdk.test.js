const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const http = require("node:http");

const {
  buildMirrorPayload,
  buildMirrorCheckoutUrl,
  buildCallbackSignature,
  verifyCallbackSignature,
  verifyPurchase
} = require("../dist/index.js");

function fromBase64Url(input) {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padding = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + padding, "base64");
}

function decryptClientEmail(encoded, token) {
  const raw = fromBase64Url(encoded);
  const iv = raw.subarray(0, 12);
  const tag = raw.subarray(raw.length - 16);
  const ciphertext = raw.subarray(12, raw.length - 16);
  const key = crypto.createHash("sha256").update(token, "utf8").digest();
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}

test("buildMirrorPayload round-trips base64url payload and AES-256-GCM encrypted clientEmail", () => {
  const built = buildMirrorPayload({
    thanksPage: "  https://merchant.example.com/thanks?order=42  ",
    cancelUrl: "https://merchant.example.com/cancel",
    callbackSecret: "cb_secret_123456",
    token: "tok_live_987654",
    clientEmail: " buyer@example.com "
  });

  assert.doesNotMatch(built.payloadBase64Url, /[+/=]/);
  const decoded = JSON.parse(fromBase64Url(built.payloadBase64Url).toString("utf8"));

  assert.deepEqual(decoded, built.payload);
  assert.equal(decoded.THANKS_PAGE, "https://merchant.example.com/thanks?order=42");
  assert.equal(decoded.CANCEL_URL, "https://merchant.example.com/cancel");
  assert.equal(decoded.MIRROR_PAGE_CALLBACK_SECRET, "cb_secret_123456");
  assert.equal(decoded.TOKEN, "tok_live_987654");
  assert.notEqual(decoded.CLIENT_EMAIL, "buyer@example.com");
  assert.equal(decryptClientEmail(decoded.CLIENT_EMAIL, "tok_live_987654"), "buyer@example.com");
});

test("buildMirrorPayload rejects non-HTTPS URLs and missing required fields", () => {
  const base = {
    thanksPage: "https://merchant.example.com/thanks",
    cancelUrl: "https://merchant.example.com/cancel",
    callbackSecret: "cb_secret_123456",
    token: "tok_live_987654",
    clientEmail: "buyer@example.com"
  };

  assert.throws(
    () => buildMirrorPayload({ ...base, thanksPage: "http://merchant.example.com/thanks" }),
    /thanksPage must use https/
  );
  assert.throws(
    () => buildMirrorPayload({ ...base, cancelUrl: "not-a-url" }),
    /cancelUrl must be a valid URL/
  );
  assert.throws(
    () => buildMirrorPayload({ ...base, callbackSecret: "   " }),
    /callbackSecret is required/
  );
  assert.throws(
    () => buildMirrorPayload({ ...base, token: "" }),
    /token is required/
  );
  assert.throws(
    () => buildMirrorPayload({ ...base, clientEmail: "" }),
    /clientEmail is required/
  );
});

test("buildMirrorCheckoutUrl trims trailing slashes and encodes segments", () => {
  const url = buildMirrorCheckoutUrl(
    "https://pay.licensechain.app///",
    "prod/123",
    "abc_123-XYZ"
  );
  assert.equal(url, "https://pay.licensechain.app/checkout/prod%2F123?payload=abc_123-XYZ");

  assert.throws(() => buildMirrorCheckoutUrl("", "prod_1", "abc"), /payBaseUrl is required/);
  assert.throws(() => buildMirrorCheckoutUrl("https://pay.licensechain.app", "", "abc"), /productId is required/);
  assert.throws(() => buildMirrorCheckoutUrl("https://pay.licensechain.app", "prod_1", ""), /payloadBase64Url is required/);
});

test("buildCallbackSignature and verifyCallbackSignature are deterministic and tamper-evident", () => {
  const secret = "mirror_cb_secret_xyz";
  const paramsA = new URLSearchParams("status=paid&license=LIC-001&order=99");
  const paramsB = new URLSearchParams("order=99&status=paid&license=LIC-001&signature=ignored");

  const sigA = buildCallbackSignature(paramsA, secret);
  const sigB = buildCallbackSignature(paramsB, secret);
  assert.equal(sigA, sigB);
  assert.match(sigA, /^[0-9a-f]{64}$/);

  const signedUrl = `https://merchant.example.com/thanks?order=99&status=paid&license=LIC-001&signature=${sigA}`;
  const signedQuery = `license=LIC-001&order=99&signature=${sigA}&status=paid`;

  assert.equal(verifyCallbackSignature(signedUrl, secret), true);
  assert.equal(verifyCallbackSignature(signedQuery, secret), true);
  assert.equal(verifyCallbackSignature(signedUrl.replace("order=99", "order=100"), secret), false);
  assert.equal(verifyCallbackSignature(signedUrl, "wrong_secret"), false);
  assert.equal(verifyCallbackSignature(signedUrl, "   "), false);
  assert.equal(verifyCallbackSignature("https://merchant.example.com/thanks?order=99", secret), false);
});

test("verifyPurchase calls POST /api/checkout/mirror/validate and handles success and errors", async (t) => {
  let lastRequest = null;

  const server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      lastRequest = {
        method: req.method,
        url: req.url,
        contentType: req.headers["content-type"],
        body: JSON.parse(body || "{}")
      };

      if (lastRequest.body.license === "LIC-VALID") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            success: true,
            verified: true,
            status: "active",
            purchase: {
              id: "pur_001",
              productId: "prod_001",
              createdAt: "2026-12-10T00:00:00.000Z",
              transactionId: "tx_001"
            }
          })
        );
        return;
      }

      if (lastRequest.body.license === "LIC-ERR-MSG") {
        res.writeHead(404, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "License not found" }));
        return;
      }

      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({}));
    });
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/`;

  const ok = await verifyPurchase({
    apiBaseUrl: baseUrl,
    license: "LIC-VALID",
    email: "buyer@example.com"
  });

  assert.equal(ok.success, true);
  assert.equal(ok.verified, true);
  assert.equal(ok.status, "active");
  assert.equal(ok.purchase.id, "pur_001");
  assert.deepEqual(lastRequest, {
    method: "POST",
    url: "/api/checkout/mirror/validate",
    contentType: "application/json",
    body: { license: "LIC-VALID", email: "buyer@example.com" }
  });

  await assert.rejects(
    () => verifyPurchase({ apiBaseUrl: baseUrl, license: "LIC-ERR-MSG", email: "buyer@example.com" }),
    /License not found/
  );

  await assert.rejects(
    () => verifyPurchase({ apiBaseUrl: baseUrl, license: "LIC-ERR-500", email: "buyer@example.com" }),
    /Request failed with 500/
  );
});
