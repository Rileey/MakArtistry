// Rules shared by the browser and the server for files customers attach.
// A chosen file travels through the cart as a token holding its upload ID and file name.
export const CUSTOMER_UPLOAD_MAX_BYTES = 10 * 1024 * 1024;
export const CUSTOMER_UPLOAD_MAX_FILES = 5;
export const CUSTOMER_UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif", "application/pdf"];

const TOKEN_PREFIX = /upload:[a-z0-9]+\|/g;

export const uploadToken = (id: string, fileName: string) => `upload:${id}|${fileName}`;
export const stripUploadTokens = (text: string) => text.replace(TOKEN_PREFIX, "");
export const uploadIdsIn = (value: unknown) => [...new Set([...JSON.stringify(value ?? "").matchAll(/upload:([a-z0-9]+)\|/g)].map((match) => match[1]))];
export const safeFileName = (name: string) => name.replace(/[^\p{L}\p{N} ._()-]/gu, "_").trim().slice(0, 150) || "file";

// A cart stays in the customer's browser, so a finished file gets time to reach checkout.
const VERIFIED_LIFETIME_DAYS = 14;
const UNVERIFIED_LIFETIME_DAYS = 1;
const DAY = 86_400_000;

export const abandonedCutoffs = (now: Date) => ({
  verifiedBefore: new Date(now.getTime() - VERIFIED_LIFETIME_DAYS * DAY),
  unverifiedBefore: new Date(now.getTime() - UNVERIFIED_LIFETIME_DAYS * DAY),
});
