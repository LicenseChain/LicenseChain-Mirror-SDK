//! Mirror payload demo. Production: seller backend may return 4xx before Pay — surface upstreamMessage (see docs/INTEGRATION.md).
use aes_gcm::aead::{Aead, KeyInit, OsRng};
use aes_gcm::{Aes256Gcm, Nonce};
use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use rand::RngCore;
use serde_json::json;
use sha2::{Digest, Sha256};

fn encrypt_client_email(client_email: &str, token: &str) -> String {
    let key = Sha256::digest(token.as_bytes());
    let cipher = Aes256Gcm::new_from_slice(&key).unwrap();
    let mut iv = [0u8; 12];
    OsRng.fill_bytes(&mut iv);
    let nonce = Nonce::from_slice(&iv);
    let ciphertext = cipher.encrypt(nonce, client_email.as_bytes()).unwrap();

    let mut out = iv.to_vec();
    out.extend(ciphertext);
    URL_SAFE_NO_PAD.encode(out)
}

fn main() {
    let product_id = "YOUR_PRODUCT_ID";
    let token = "order_12345_token";
    let client_email = "buyer@example.com";
    let callback_secret = "your_callback_secret";

    let payload = json!({
        "THANKS_PAGE": "https://seller.example.com/thanks",
        "CANCEL_URL": "https://seller.example.com/cancel",
        "MIRROR_PAGE_CALLBACK_SECRET": callback_secret,
        "TOKEN": token,
        "CLIENT_EMAIL": encrypt_client_email(client_email, token)
    });

    let payload_b64 = URL_SAFE_NO_PAD.encode(payload.to_string().as_bytes());
    let checkout_url = format!(
        "https://pay.licensechain.app/checkout/{}?payload={}",
        product_id, payload_b64
    );
    println!("Redirect to: {}", checkout_url);
}
