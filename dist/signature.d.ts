export declare function buildCallbackSignature(searchParams: URLSearchParams, callbackSecret: string): string;
export declare function verifyCallbackSignature(urlOrQuery: string, callbackSecret: string): boolean;
