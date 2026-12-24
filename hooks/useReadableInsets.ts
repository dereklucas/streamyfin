import { useMemo } from "react";
import { useWindowDimensions } from "react-native";
import type { EdgeInsets } from "react-native-safe-area-context";
import { TABLET_FORM_MAX_WIDTH } from "@/constants/Tablet";
import { useSafeAreaInsets } from "@/hooks/useSafeAreaInsets";
import { readableSideInset } from "@/utils/tabletLayout";

/**
 * The safe area, with its sides widened on a tablet so that what is laid out
 * between them is a centred column of at most `maxWidth`. For a page of
 * settings or a form: across a whole iPad the label and its switch sit at
 * opposite edges of the screen. On a phone, the safe area as it is.
 *
 * Put it on a scroll view's content, not around the scroll view, so that the
 * page still scrolls from anywhere on the screen.
 */
export const useReadableInsets = (
  maxWidth = TABLET_FORM_MAX_WIDTH,
): EdgeInsets => {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const side = readableSideInset({ width, height }, maxWidth);
  return useMemo(
    () => ({
      ...insets,
      left: Math.max(insets.left, side),
      right: Math.max(insets.right, side),
    }),
    [insets, side],
  );
};
