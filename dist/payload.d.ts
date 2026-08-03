import { BuiltMirrorPayload, MirrorPayloadInput } from "./types";
export declare function buildMirrorPayload(input: MirrorPayloadInput): BuiltMirrorPayload;
export declare function buildMirrorCheckoutUrl(payBaseUrl: string, productId: string, payloadBase64Url: string): string;
