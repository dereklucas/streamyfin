/**
 * Cosmo's faces. Each name is both the file's (Android looks a font up by it)
 * and the font's PostScript name (iOS does), and app.json embeds the files.
 */
export const BRAND_FONTS = {
  /** Titles without a logo, and headings. */
  heading: "Fredoka-SemiBold",
  /** Everything else. */
  regular: "Rubik-Regular",
  medium: "Rubik-Medium",
  semiBold: "Rubik-SemiBold",
  bold: "Rubik-Bold",
} as const;

/**
 * The letters past basic Latin each font draws, as the inside of a character
 * class. Text with any other letter keeps the system font whole: the platform
 * would otherwise swap faces in the middle of a word.
 */
export const FREDOKA_LETTERS =
  "\u00c0-\u00ff\u0131\u0141\u0142\u0152\u0153\u0160\u0161\u0178\u017d\u017e\u0192\u05d0-\u05ea";
export const RUBIK_LETTERS =
  "\u00c0-\u0161\u0164-\u017f\u0192\u01fc-\u01ff\u0218-\u021b\u02bc\u0400-\u045f\u0490-\u049d\u04a0-\u04a5\u04aa\u04ab\u04ae-\u04b1\u04b6-\u04bb\u04c0-\u04c2\u04cb\u04cc\u04cf-\u04d9\u04dc-\u04df\u04e2-\u04e9\u04ee-\u04f9\u05d0-\u05ea\u0621-\u063a\u0640-\u0655\u067e\u0686\u0698\u06a9\u06af\u06cc\u1e80-\u1e85\u1e9e\u1ef2\u1ef3";
