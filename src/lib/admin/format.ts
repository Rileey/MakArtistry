import { stripUploadTokens } from "@/lib/customer-uploads";

// Display formatting shared by the admin screens. All times show in the studio's timezone,
// because the server's own timezone differs between a laptop and a Vercel region.
const TIME_ZONE = "Africa/Lagos";
const LOCALE = "en-GB";

const dateFormat = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short", year: "numeric", timeZone: TIME_ZONE });
const dateTimeFormat = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE });

export const formatDate = (value: Date) => dateFormat.format(value);
export const formatDateTime = (value: Date) => dateTimeFormat.format(value);
export const formatNaira = (amount: number) => `₦${amount.toLocaleString(LOCALE)}`;
export const formatKobo = (kobo: number) => formatNaira(kobo / 100);

export function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

// IN_PROGRESS becomes "In progress".
export const formatStatus = (status: string) => capitalize(status.replaceAll("_", " ").toLowerCase());

// custom_order.updated becomes "Custom order updated".
export const formatAuditAction = (action: string) => capitalize(action.replaceAll(/[._]/g, " ").toLowerCase());

// ribbonColor becomes "Ribbon color".
const formatFieldName = (key: string) => capitalize(key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replaceAll(/[._-]/g, " ").toLowerCase());

export function initials(name: string | null, email: string) {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  const letters = words.length ? words.slice(0, 2).map((word) => word[0]) : [email[0]];
  return letters.join("").toUpperCase();
}

// Order lines store the buyer's choices as JSON. Returns readable rows, or none if the JSON is unusable.
export function parseCustomization(raw: string): { label: string; value: string }[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return [];
  return Object.entries(parsed)
    .filter(([, value]) => value !== null && value !== undefined && value !== "")
    .map(([key, value]) => ({
      label: formatFieldName(key),
      value: stripUploadTokens(typeof value === "boolean" ? (value ? "Yes" : "No") : Array.isArray(value) ? value.join(", ") : typeof value === "object" ? JSON.stringify(value) : String(value)),
    }));
}
