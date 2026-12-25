import { useAccentColor } from "@/components/title/TitleStyle";
import { SEASON_ICON_SIZE } from "@/constants/Values";
import { HeaderIcon } from "./HeaderIcon";

/**
 * Keep the component types passed to `DownloadItems` stable across download
 * updates. Inline definitions remount the glyph on every parent render,
 * making the download buttons flicker.
 */
export const SingleItemDownloadIcon = () => <HeaderIcon name='downloads' />;
export const SingleItemDownloadedIcon = () => (
  <HeaderIcon name='downloaded' tintColor={useAccentColor()} />
);

/** The smaller row glyph beside the season selector, for both states. */
export const SeasonDownloadIcon = () => (
  <HeaderIcon name='downloads' size={SEASON_ICON_SIZE} />
);
export const SeasonDownloadedIcon = () => (
  <HeaderIcon
    name='downloaded'
    tintColor={useAccentColor()}
    size={SEASON_ICON_SIZE}
  />
);
