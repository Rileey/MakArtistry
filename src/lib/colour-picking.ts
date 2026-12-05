"use client";

import { useSyncExternalStore } from "react";

// The pieces a colour picker needs in the browser, shared by the custom-illustration brief and by
// the colour-wheel field on a product, so both behave the same way.

/** The ring that marks "any colour at all", as opposed to a fixed set of swatches. */
export const COLOUR_WHEEL = "conic-gradient(#e05a5a, #e8c14d, #6cc47f, #5aa9e6, #a5668b, #e05a5a)";

/** A colour opens on one of these, so a picker never starts on plain black. */
export const STARTING_COLOURS = ["#a5668b", "#5aa9e6", "#e8c14d", "#6cc47f", "#e05a5a", "#2f4858", "#f2a65a", "#7b6cc4", "#d17ba8", "#3c8d7a"];

type EyeDropperResult = { sRGBHex: string };
type EyeDropperWindow = Window & { EyeDropper?: new () => { open: () => Promise<EyeDropperResult> } };

const subscribeNever = () => () => {};

/** Whether this browser can sample a colour from the screen. Chrome and Edge can; Safari cannot. */
export const useEyeDropper = () => useSyncExternalStore(subscribeNever, () => "EyeDropper" in window, () => false);

/**
 * Opens the browser's screen sampler and returns the colour chosen, or null if the customer
 * pressed Escape or the browser has no sampler.
 */
export async function sampleScreenColour(): Promise<string | null> {
  const EyeDropper = (window as EyeDropperWindow).EyeDropper;
  if (!EyeDropper) return null;
  try {
    return (await new EyeDropper().open()).sRGBHex;
  } catch {
    // The customer pressed Escape.
    return null;
  }
}
