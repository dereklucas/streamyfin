/** The text and icons on a title's colour, and on marigold. */
export const BRAND_INK = "#140D11";

/** The app's own colour, and a title's when its artwork has none. */
export const BRAND_MARIGOLD = "#F6B72B";

/**
 * How far a title's colour may stray from marigold (OKLCH: lightness 0.81,
 * chroma 0.16). See utils/titleColor.ts.
 */
export const TITLE_COLOR = {
  minLightness: 0.68,
  maxLightness: 0.82,
  minChroma: 0.18,
  maxChroma: 0.2,
  /** WCAG's floor for normal text, for the label on the button. */
  minContrast: 4.5,
  hueBins: 24,
  /** Below this a pixel reads as grey. */
  visibleChroma: 0.03,
  /** Mean squared chroma under which the artwork counts as black and white. */
  minColorfulness: 0.0003,
} as const;
