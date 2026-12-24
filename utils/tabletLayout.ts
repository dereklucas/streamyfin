import {
  TABLET_HEADER_ASPECT_RATIO,
  TABLET_HEADER_MAX_HEIGHT_RATIO,
  TABLET_MIN_SHORT_SIDE,
} from "@/constants/Tablet";

interface WindowSize {
  width: number;
  height: number;
}

/** Whether a window this size gets the tablet layout. */
export const isTabletWindow = ({ width, height }: WindowSize): boolean =>
  Math.min(width, height) >= TABLET_MIN_SHORT_SIDE;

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
