// Mirror payload demo. Production: seller backend may return 4xx before Pay — surface upstreamMessage (see docs/INTEGRATION.md).
package main

import (
	"bytes"
	"crypto/aes"
	"crypto/cipher"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"sort"
)

func b64url(data []byte) string {
	return base64.RawURLEncoding.EncodeToString(data)
}

func encryptClientEmail(clientEmail string, token string) (string, error) {
	key := sha256.Sum256([]byte(token))
	block, err := aes.NewCipher(key[:])
	if err != nil {
		return "", err
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return "", err
	}
	iv := make([]byte, 12)
	if _, err := io.ReadFull(rand.Reader, iv); err != nil {
		return "", err
	}
	ciphertext := gcm.Seal(nil, iv, []byte(clientEmail), nil)
	return b64url(append(iv, ciphertext...)), nil
}

func verifyCallbackSignature(params map[string]string, callbackSecret string) bool {
	signature, ok := params["signature"]
	if !ok {
		return false
	}
	keys := make([]string, 0, len(params))
	for k := range params {
		if k != "signature" {
			keys = append(keys, k)
		}
	}
	sort.Strings(keys)
	var canonical string
	for i, k := range keys {
		if i > 0 {
			canonical += "&"
		}
		canonical += k + "=" + params[k]
	}
	mac := hmac.New(sha256.New, []byte(callbackSecret))
	mac.Write([]byte(canonical))
	expected := hex.EncodeToString(mac.Sum(nil))
	return hmac.Equal([]byte(expected), []byte(signature))
}

func verifyPurchase(licenseKey string, email string) error {
	body, _ := json.Marshal(map[string]string{
		"license": licenseKey,
		"email":   email,
	})
	res, err := http.Post("https://pay.licensechain.app/api/checkout/mirror/validate", "application/json", bytes.NewBuffer(body))
	if err != nil {
		return err
	}
	defer res.Body.Close()
	var payload map[string]any
	if err := json.NewDecoder(res.Body).Decode(&payload); err != nil {
		return err
	}
	fmt.Println("verifyPurchase:", payload)
	return nil
}

func main() {
	productID := "YOUR_PRODUCT_ID"
	token := "order_12345_token"
	clientEmail := "buyer@example.com"
	callbackSecret := "your_callback_secret"

	encryptedEmail, err := encryptClientEmail(clientEmail, token)
	if err != nil {
		panic(err)
	}

	payload := map[string]string{
		"THANKS_PAGE":                  "https://seller.example.com/thanks",
		"CANCEL_URL":                   "https://seller.example.com/cancel",
		"MIRROR_PAGE_CALLBACK_SECRET":  callbackSecret,
		"TOKEN":                        token,
		"CLIENT_EMAIL":                 encryptedEmail,
	}
	jsonPayload, _ := json.Marshal(payload)
	payloadB64 := b64url(jsonPayload)
	checkoutURL := fmt.Sprintf("https://pay.licensechain.app/checkout/%s?payload=%s", productID, payloadB64)
	fmt.Println("Redirect to:", checkoutURL)
}
