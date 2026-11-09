// Colour preferences on custom artwork: a list of hex codes such as #a5668b.
export const MAX_COLOURS = 10;
export const HEX_COLOUR = /^#[0-9a-f]{6}$/i;

export const isColourList = (value: string) => value.split(/,\s*/).every((part) => HEX_COLOUR.test(part));

// Server check. A single string is still accepted, because carts saved before colours became a list hold one.
export function colourConfigProblem(value: unknown): string | null {
  if (value === undefined || value === "") return null;
  const colours = typeof value === "string" ? [value] : value;
  if (!Array.isArray(colours) || !colours.every((colour) => typeof colour === "string" && HEX_COLOUR.test(colour))) return "Colours must be hex codes such as #a5668b.";
  if (colours.length > MAX_COLOURS) return `Choose up to ${MAX_COLOURS} colours.`;
  return null;
}
