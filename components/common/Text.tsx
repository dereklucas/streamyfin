import { Text as RNText, StyleSheet, type TextProps } from "react-native";
import { useHasBrandFonts } from "@/components/title/TitleStyle";
import { brandFontStyle, ownText } from "@/utils/brandFont";

interface Props extends TextProps {
  /** Which of Cosmo's fonts, on the pages that have them. */
  brandRole?: "heading" | "body";
}

export function Text({ style, brandRole = "body", ...props }: Props) {
  const hasBrandFonts = useHasBrandFonts();
  const flat = hasBrandFonts ? StyleSheet.flatten(style) : undefined;
  // Rubik's italics are not bundled, and a font a caller chose stays.
  const brand =
    hasBrandFonts && !flat?.fontFamily && flat?.fontStyle !== "italic"
      ? brandFontStyle(ownText(props.children), brandRole, flat?.fontWeight)
      : null;
  return (
    <RNText
      allowFontScaling={false}
      style={[{ color: "white" }, style, brand]}
      {...props}
    />
  );
}
