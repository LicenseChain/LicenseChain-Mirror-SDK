"""Mirror payload demo. Production: seller backend may return 4xx before Pay — surface upstreamMessage (see docs/INTEGRATION.md)."""
import base64
import hashlib
import hmac
import json
import os
import requests
from cryptography.hazmat.primitives.ciphers.aead import AESGCM


def b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode("utf-8").rstrip("=")


def encrypt_client_email(client_email: str, token: str) -> str:
    key = hashlib.sha256(token.encode("utf-8")).digest()
    iv = os.urandom(12)
    aes = AESGCM(key)
    encrypted = aes.encrypt(iv, client_email.encode("utf-8"), None)
    return b64url(iv + encrypted)


def build_payload(thanks_page: str, cancel_url: str, callback_secret: str, token: str, client_email: str) -> str:
    payload = {
        "THANKS_PAGE": thanks_page,
        "CANCEL_URL": cancel_url,
        "MIRROR_PAGE_CALLBACK_SECRET": callback_secret,
        "TOKEN": token,
        "CLIENT_EMAIL": encrypt_client_email(client_email, token),
    }
    return b64url(json.dumps(payload).encode("utf-8"))


def verify_signature(params: dict, callback_secret: str) -> bool:
    signature = params.get("signature")
    if not signature:
        return False
    canon_pairs = []
    for key in sorted(k for k in params.keys() if k != "signature"):
        canon_pairs.append(f"{key}={params[key]}")
    canonical = "&".join(canon_pairs)
    expected = hmac.new(callback_secret.encode("utf-8"), canonical.encode("utf-8"), hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature)


def verify_purchase(license_key: str, email: str):
    res = requests.post(
        "https://pay.licensechain.app/api/checkout/mirror/validate",
        json={"license": license_key, "email": email},
        timeout=15,
    )
    res.raise_for_status()
    return res.json()


if __name__ == "__main__":
    product_id = "YOUR_PRODUCT_ID"
    token = "order_12345_token"
    client_email = "buyer@example.com"
    callback_secret = "your_callback_secret"

    payload_b64 = build_payload(
        "https://seller.example.com/thanks",
        "https://seller.example.com/cancel",
        callback_secret,
        token,
        client_email,
    )

    checkout_url = f"https://pay.licensechain.app/checkout/{product_id}?payload={payload_b64}"
    print("Redirect to:", checkout_url)
