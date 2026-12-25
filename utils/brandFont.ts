import { Children, isValidElement, type ReactNode } from "react";
import type { TextStyle } from "react-native";
import { BRAND_FONTS, FREDOKA_LETTERS, RUBIK_LETTERS } from "@/constants/Fonts";

// Everything from Latin-1's letters up to the punctuation block, and from the
// scripts after it up to the symbols and emoji, that the font does not list.
const outside = (letters: string) =>
  new RegExp(
    `(?![${letters}])[\\u00c0-\\u1fff\\u2c00-\\ud7ff\\uf900-\\ufdff\\ufe70-\\uffef]`,
  );
const NOT_FREDOKA = outside(FREDOKA_LETTERS);
const NOT_RUBIK = outside(RUBIK_LETTERS);

/** The text a node draws itself; a nested Text answers for its own. */
export const ownText = (children: ReactNode): string =>
  Children.toArray(children)
    .map((child) =>
      isValidElement(child) ? "" : typeof child === "object" ? "" : `${child}`,
    )
    .join("");

const bodyFace = (weight: TextStyle["fontWeight"]) => {
  switch (String(weight ?? "normal")) {
    case "500":
    case "medium":
      return BRAND_FONTS.medium;
    case "600":
    case "semibold":
      return BRAND_FONTS.semiBold;
    case "700":
    case "800":
    case "900":
    case "bold":
      return BRAND_FONTS.bold;
    default:
      return BRAND_FONTS.regular;
  }
};

/**
 * The style that draws `text` in Cosmo's font, or null to leave it to the
 * system's: the font lacks one of its letters. The face carries the weight, so
 * the weight itself is cleared, or Android would embolden a bold face.
 */
export const brandFontStyle = (
  text: string,
  role: "heading" | "body",
  weight?: TextStyle["fontWeight"],
): Pick<TextStyle, "fontFamily" | "fontWeight"> | null => {
  if ((role === "heading" ? NOT_FREDOKA : NOT_RUBIK).test(text)) return null;
  return {
    fontFamily: role === "heading" ? BRAND_FONTS.heading : bodyFace(weight),
    fontWeight: "normal",
  };
};
