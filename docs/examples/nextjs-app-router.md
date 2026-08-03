# Next.js App Router — Mirror checkout example

Use `@licensechain/mirror-sdk` on the server. Never expose `callbackSecret` to the browser.

## 1) Seller API route (BFF)

Create `app/api/licensechain/checkout/route.ts`:

```ts
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { buildMirrorPayload, buildMirrorCheckoutUrl } from "@licensechain/mirror-sdk";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const productId = body.productId as string;
  const customerEmail = body.customerEmail as string;

  const callbackSecret = process.env.MIRROR_CALLBACK_SECRET;
  if (!productId || !customerEmail || !callbackSecret) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  // Optional: create order on your backend first; surface upstreamMessage on 4xx
  const orderRes = await fetch(`${process.env.API_BASE_URL}/v1/orders/checkout`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.API_TOKEN}` },
    body: JSON.stringify({ productId, email: customerEmail }),
  });
  const orderJson = await orderRes.json().catch(() => ({}));
  if (!orderRes.ok) {
    return NextResponse.json(
      {
        error: "Failed to prepare checkout",
        upstreamStatus: orderRes.status,
        upstreamMessage: orderJson.message ?? orderJson.error,
      },
      { status: orderRes.status >= 400 && orderRes.status < 500 ? orderRes.status : 502 }
    );
  }

  const token = (orderJson.token as string) || randomUUID();
  const thanksPage = process.env.THANKS_PAGE_URL ?? "https://yourdomain.com/thank-you";
  const cancelUrl = process.env.CANCEL_PAGE_URL ?? "https://yourdomain.com/cancel";

  const { payloadBase64Url } = buildMirrorPayload({
    callbackSecret,
    token,
    clientEmail: customerEmail,
    thanksPage,
    cancelUrl,
  });

  const checkoutUrl = buildMirrorCheckoutUrl(
    "https://pay.licensechain.app",
    productId,
    payloadBase64Url
  );

  return NextResponse.json({ checkoutUrl });
}
```

## 2) Checkout button (client)

```tsx
"use client";

import { useState } from "react";

export function PayButton({ productId, customerEmail }: { productId: string; customerEmail: string }) {
  const [loading, setLoading] = useState(false);

  const onBuy = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/licensechain/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, customerEmail }),
      });
      const data = await res.json() as { error?: string; upstreamMessage?: string; checkoutUrl?: string };
      if (!res.ok) {
        const message =
          typeof data.upstreamMessage === "string" && data.upstreamMessage.trim() !== ""
            ? data.upstreamMessage.trim()
            : (data.error ?? "Failed to prepare checkout");
        throw new Error(message);
      }
      if (!data.checkoutUrl) throw new Error("Missing checkout URL");
      window.location.href = data.checkoutUrl;
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : "Could not start checkout");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button onClick={onBuy} disabled={loading}>
      {loading ? "Redirecting..." : "Pay with Card"}
    </button>
  );
}
```

## 3) Thank-you / cancel callback route

Create `app/api/licensechain/callback/route.ts`:

```ts
import { NextRequest, NextResponse } from "next/server";
import { verifyCallbackSignature, verifyPurchase } from "@licensechain/mirror-sdk";

export async function GET(req: NextRequest) {
  const secret = process.env.MIRROR_CALLBACK_SECRET;
  if (!secret) {
    return NextResponse.json({ ok: false, error: "Missing callback secret" }, { status: 500 });
  }

  const url = new URL(req.url);
  const valid = verifyCallbackSignature(url.toString(), secret);
  if (!valid) {
    return NextResponse.json({ ok: false, error: "Invalid signature" }, { status: 401 });
  }

  const status = url.searchParams.get("status") ?? "";
  if (status === "canceled") {
    return NextResponse.json({ ok: true, status: "canceled" });
  }

  if (status === "successful") {
    const lcg = url.searchParams.get("LCG") ?? "";
    if (!lcg) {
      return NextResponse.json({ ok: false, error: "Missing LCG" }, { status: 400 });
    }
    const email = url.searchParams.get("email") ?? ""; // or from your session
    const purchase = await verifyPurchase({
      apiBaseUrl: "https://pay.licensechain.app",
      license: lcg,
      email,
    });
    if (!purchase.verified) {
      return NextResponse.json({ ok: false, error: "Purchase not verified" }, { status: 403 });
    }
    return NextResponse.json({ ok: true, status: "successful", license: lcg });
  }

  return NextResponse.json({ ok: true, status: status || "pending" });
}
```

## Pay behavior notes

- Pay reads `THANKS_PAGE` and `CANCEL_URL` from the decoded `?payload=` (same priority pattern as `TOKEN`).
- Stripe cancel returns via `https://pay.licensechain.app/api/checkout/return?outcome=cancel&redirect_id=...` then redirects to `CANCEL_URL` with signed `status=canceled`.
- Do not add Stripe keys to the seller site; Pay handles card processing.

See also: [`docs/INTEGRATION.md`](../INTEGRATION.md), [Mirror SDK guide](https://docs.licensechain.app/guides/mirror-sdk/), and [Pay Mirror API](https://docs.licensechain.app/guides/pay-mirror-api/).
