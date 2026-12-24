import { useMemo } from "react";
import { useWindowDimensions } from "react-native";
import { TABLET_CARD_SCALE } from "@/constants/Tablet";
import { isTabletWindow } from "@/utils/tabletLayout";
import { CARD_LAYOUTS, type CardKind, type CardLayout } from "./CardData";

/**
 * A row's card geometry in the current window: `CARD_LAYOUTS`, with larger
 * cards on a tablet. A row and its skeleton both read it, so they agree.
 */
export const useCardLayout = (kind: CardKind): CardLayout => {
  const isTablet = isTabletWindow(useWindowDimensions());
  return useMemo(() => {
    const layout = CARD_LAYOUTS[kind];
    if (!isTablet) return layout;
    return {
      ...layout,
      cardWidth: Math.round(layout.cardWidth * TABLET_CARD_SCALE),
    };
  }, [kind, isTablet]);
};
