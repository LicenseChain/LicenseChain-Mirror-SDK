export type MirrorPayloadInput = {
    thanksPage: string;
    cancelUrl: string;
    callbackSecret: string;
    token: string;
    clientEmail: string;
};
export type BuiltMirrorPayload = {
    payload: {
        THANKS_PAGE: string;
        CANCEL_URL: string;
        MIRROR_PAGE_CALLBACK_SECRET: string;
        TOKEN: string;
        CLIENT_EMAIL: string;
    };
    payloadBase64Url: string;
};
export type VerifyPurchaseInput = {
    apiBaseUrl: string;
    license: string;
    email: string;
    fetchImpl?: typeof fetch;
};
export type VerifyPurchaseResult = {
    success: boolean;
    verified: boolean;
    status: string;
    purchase?: {
        id: string;
        productId: string;
        createdAt: string;
        transactionId: string | null;
    };
};
