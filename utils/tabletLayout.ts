import { Platform } from "react-native";
import {
  TABLET_HEADER_ASPECT_RATIO,
  TABLET_HEADER_MAX_HEIGHT_RATIO,
  TABLET_LIBRARY_TILE_MIN_WIDTH,
  TABLET_MIN_SHORT_SIDE,
} from "@/constants/Tablet";

interface WindowSize {
  width: number;
  height: number;
}

/**
 * Whether a window this size gets the tablet layout. Never on a TV, which is
 * as large in points but has layouts of its own.
 */
export const isTabletWindow = ({ width, height }: WindowSize): boolean =>
  !Platform.isTV && Math.min(width, height) >= TABLET_MIN_SHORT_SIDE;

/**
 * Height of a detail page's artwork, in layout points. A phone keeps
 * `phoneHeight`; a tablet shows the backdrop whole, up to a share of the
 * window. At the phone's height an iPad cropped it to a thin strip.
 */
export const detailHeaderHeight = (
  window: WindowSize,
  phoneHeight: number,
): number =>
  isTabletWindow(window)
    ? Math.round(
        Math.min(
          window.width / TABLET_HEADER_ASPECT_RATIO,
          window.height * TABLET_HEADER_MAX_HEIGHT_RATIO,
        ),
      )
    : phoneHeight;

/**
 * Height of a home hero card, in layout points. A tablet gives the backdrop as
 * much of its shape as the window has room for, and never less than
 * `phoneHeight`, the card's height on a phone.
 */
export const heroCardHeight = (
  window: WindowSize,
  cardWidth: number,
  phoneHeight: number,
): number =>
  isTabletWindow(window)
    ? Math.max(
        phoneHeight,
        Math.round(
          Math.min(
            cardWidth / TABLET_HEADER_ASPECT_RATIO,
            window.height * TABLET_HEADER_MAX_HEIGHT_RATIO,
          ),
        ),
      )
    : phoneHeight;

/**
 * The space left on each side of a centred column of at most `maxWidth`, in
 * points. None on a phone, landscape included.
 */
export const readableSideInset = (
  window: WindowSize,
  maxWidth: number,
): number =>
  isTabletWindow(window) ? Math.max(0, (window.width - maxWidth) / 2) : 0;

/** How many library tiles go side by side in `width` points of a tablet. */
export const libraryTileColumns = (width: number): number =>
  Math.max(2, Math.floor(width / TABLET_LIBRARY_TILE_MIN_WIDTH));
