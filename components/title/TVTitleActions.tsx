import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import type { PropsWithChildren } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { useAccentColor } from "@/components/title/TitleStyle";
import { TVTitleButton } from "@/components/title/TVTitleButton";
import { TVTitleMenu } from "@/components/title/TVTitleMenu";
import { TVProgressBar } from "@/components/tv/TVProgressBar";
import {
  TITLE_PROGRESS_TRACK,
  TV_TITLE_PROGRESS_HEIGHT,
  TV_TITLE_PROGRESS_WIDTH,
} from "@/constants/TitlePage";
import { useJellyfinWatchlist } from "@/hooks/useJellyfinWatchlist";
import { useTrailer } from "@/hooks/useTrailer";
import { useOfflineMode } from "@/providers/OfflineModeProvider";
import { canWatchlist } from "@/utils/jellyfin/watchlist";
import { scaleSize } from "@/utils/scaleSize";

const TrailerButton: React.FC<{ item: BaseItemDto; disabled?: boolean }> = ({
  item,
  disabled,
}) => {
  const { t } = useTranslation();
  const openTrailer = useTrailer(item);
  if (!openTrailer) return null;
  return (
    <TVTitleButton
      icon='trailer'
      label={t("item_card.trailer")}
      disabled={disabled}
      onPress={() => void openTrailer()}
    />
  );
};

const WatchlistButton: React.FC<{
  item: BaseItemDto;
  episode?: BaseItemDto;
  disabled?: boolean;
}> = ({ item, episode, disabled }) => {
  const { t } = useTranslation();
  const accent = useAccentColor();
  const { isSaved, toggle, isReady } = useJellyfinWatchlist(item, { episode });
  return (
    <TVTitleButton
      icon={isSaved ? "watchlisted" : "watchlist"}
      iconColor={isSaved ? accent : undefined}
      label={t("item_card.watchlist")}
      accessibilityLabel={t(
        isSaved
          ? "watchlists.remove_from_watchlist"
          : "watchlists.add_to_watchlist",
      )}
      disabled={disabled}
      // Dropped until the list is known rather than disabled: that would hand
      // the focus to a neighbour.
      onPress={() => {
        if (isReady) toggle();
      }}
    />
  );
};

interface Props {
  item: BaseItemDto;
  /** What Play plays, whose progress shows: the item, or a show's episode. */
  playing?: BaseItemDto;
  /** What the watched mark goes on, when a version keeps its own. */
  playedItem?: BaseItemDto;
  isPlayedPending?: boolean;
  /** Every episode, on a show's page. */
  episodes?: BaseItemDto[];
  /** The season on screen, on a show's page. */
  season?: { name: string; episodes: BaseItemDto[] };
  /** No Play button to take the page's first focus. */
  takesFocus?: boolean;
  /** A sheet of the page is open. */
  disabled?: boolean;
}

/**
 * The row of buttons on a title's page on TV: Play (the children), the trailer,
 * the watchlist and the rest under "…", over the line of what was watched.
 */
export const TVTitleActions: React.FC<PropsWithChildren<Props>> = ({
  item,
  playing,
  takesFocus = false,
  disabled = false,
  children,
  ...menu
}) => {
  const accent = useAccentColor();
  const isOffline = useOfflineMode();
  const position = playing?.UserData?.PlaybackPositionTicks ?? 0;
  const runtime = playing?.RunTimeTicks ?? 0;

  return (
    <View style={{ gap: scaleSize(24) }}>
      <View
        style={{ flexDirection: "row", flexWrap: "wrap", gap: scaleSize(16) }}
      >
        {children}
        {!isOffline && <TrailerButton item={item} disabled={disabled} />}
        {!isOffline && canWatchlist(item) && (
          <WatchlistButton item={item} episode={playing} disabled={disabled} />
        )}
        <TVTitleMenu
          {...menu}
          item={item}
          takesFocus={takesFocus}
          disabled={disabled}
        />
      </View>
      {position > 0 && runtime > 0 && (
        <TVProgressBar
          progress={position / runtime}
          fillColor={accent}
          trackColor={TITLE_PROGRESS_TRACK}
          maxWidth={TV_TITLE_PROGRESS_WIDTH}
          height={TV_TITLE_PROGRESS_HEIGHT}
        />
      )}
    </View>
  );
};
