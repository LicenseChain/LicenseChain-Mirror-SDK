<?php
// Mirror payload demo. Production: seller API may reject checkout (4xx) before Pay — surface upstreamMessage (see docs/INTEGRATION.md).

function b64url(string $data): string {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function encryptClientEmail(string $clientEmail, string $token): string {
    $key = hash('sha256', $token, true);
    $iv = random_bytes(12);
    $tag = '';
    $ciphertext = openssl_encrypt($clientEmail, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, $tag);
    return b64url($iv . $ciphertext . $tag);
}

function verifyCallbackSignature(array $params, string $callbackSecret): bool {
    if (!isset($params['signature'])) return false;
    $signature = $params['signature'];
    unset($params['signature']);
    ksort($params);

    $pairs = [];
    foreach ($params as $k => $v) {
        $pairs[] = rawurlencode($k) . '=' . rawurlencode($v);
    }
    $canonical = implode('&', $pairs);
    $expected = hash_hmac('sha256', $canonical, $callbackSecret);
    return hash_equals($expected, $signature);
}

function verifyPurchase(string $licenseKey, string $email): array {
    $ch = curl_init('https://pay.licensechain.app/api/checkout/mirror/validate');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_POSTFIELDS => json_encode([
            'license' => $licenseKey,
            'email' => $email
        ]),
    ]);
    $response = curl_exec($ch);
    if ($response === false) {
        throw new RuntimeException(curl_error($ch));
    }
    curl_close($ch);
    return json_decode($response, true) ?? [];
}

$productId = 'YOUR_PRODUCT_ID';
$token = 'order_12345_token';
$clientEmail = 'buyer@example.com';
$callbackSecret = 'your_callback_secret';

$payload = [
    'THANKS_PAGE' => 'https://seller.example.com/thanks',
    'CANCEL_URL' => 'https://seller.example.com/cancel',
    'MIRROR_PAGE_CALLBACK_SECRET' => $callbackSecret,
    'TOKEN' => $token,
    'CLIENT_EMAIL' => encryptClientEmail($clientEmail, $token),
];

$payloadB64 = b64url(json_encode($payload));
$checkoutUrl = 'https://pay.licensechain.app/checkout/' . rawurlencode($productId) . '?payload=' . rawurlencode($payloadB64);
echo "Redirect to: " . $checkoutUrl . PHP_EOL;
