import { isWebLink } from "@/lib/custom-order";

// A customer sends reference images as uploaded files or as one link, never both.
// Both are kept while they switch, so a misclick loses nothing, but only the chosen one is sent.
export type ReferenceChoice = { mode: "file" | "link"; files: string[]; link: string };

export const emptyReferenceChoice: ReferenceChoice = { mode: "file", files: [], link: "" };

const LINK_MAX = 500;
const LINK_PATTERN = /^referenceLink(-\d+)?$/;

export function referenceLinkProblem(link: string): string | null {
  const trimmed = link.trim();
  if (trimmed === "") return null;
  if (trimmed.length > LINK_MAX) return "That link is too long. Please shorten it.";
  return isWebLink(trimmed) ? null : "Links start with http:// or https://.";
}

// Cart keys: `references` holds file tokens and `referenceLink` the link, with `-2` and so on when there are several.
export function referenceEntries(choice: ReferenceChoice | undefined, suffix = ""): Record<string, string | string[]> {
  if (!choice) return {};
  if (choice.mode === "file") return choice.files.length ? { [`references${suffix}`]: choice.files } : {};
  const link = choice.link.trim();
  return link ? { [`referenceLink${suffix}`]: link } : {};
}

export const hasReference = (choice: ReferenceChoice | undefined) => Object.keys(referenceEntries(choice)).length > 0;

export const referenceReady = (choice: ReferenceChoice | undefined) => !choice || choice.mode === "file" || referenceLinkProblem(choice.link) === null;

export function describeReference(choice: ReferenceChoice, fileName: (token: string) => string) {
  const entry = Object.values(referenceEntries(choice))[0];
  if (!entry) return "None";
  return Array.isArray(entry) ? entry.map(fileName).join(", ") : entry;
}

// Server check for a cart line, since the browser's rules can be skipped.
export function referenceConfigProblem(config: Record<string, unknown>): string | null {
  for (const [key, value] of Object.entries(config)) {
    const match = LINK_PATTERN.exec(key);
    if (!match) continue;
    if (typeof value !== "string" || value.trim() === "" || referenceLinkProblem(value)) return "Links start with http:// or https://.";
    const files = config[`references${match[1] ?? ""}`];
    if (Array.isArray(files) && files.length > 0) return "Send reference files or a link, not both.";
  }
  return null;
}
