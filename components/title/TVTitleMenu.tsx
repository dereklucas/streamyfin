import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { TVTitleButton } from "@/components/title/TVTitleButton";
import { TV_TITLE_MENU_CARD } from "@/constants/TitlePage";
import { useFavorite } from "@/hooks/useFavorite";
import { useMarkAsPlayed } from "@/hooks/useMarkAsPlayed";
import { useSeerrSeriesRequest } from "@/hooks/useSeerrSeriesRequest";
import { useShuffleQueue } from "@/hooks/useShuffleQueue";
import { useSyncPlaySheet } from "@/hooks/useSyncPlaySheet";
import { useTVModalFocusRestore } from "@/hooks/useTVModalFocusRestore";
import { useTVOptionModal } from "@/hooks/useTVOptionModal";
import { useOfflineMode } from "@/providers/OfflineModeProvider";
import { useSyncPlay } from "@/providers/SyncPlayProvider";
import type { TVOptionItem } from "@/utils/atoms/tvOptionModal";
import { deferToMicrotask } from "@/utils/deferToMicrotask";
import { playableQueueItems } from "@/utils/playableQueueItems";
import { syncPlayQueueIds } from "@/utils/syncplay/queueItems";
import { pressAsOpener } from "@/utils/tvModalOpener";

interface Props {
  item: BaseItemDto;
  /** What the watched mark goes on, when a version keeps its own. */
  playedItem?: BaseItemDto;
  /** The state of that version is on its way: a mark would miss it. */
  isPlayedPending?: boolean;
  /** Every episode, on a show's page. */
  episodes?: BaseItemDto[];
  /** The season on screen, on a show's page. */
  season?: { name: string; episodes: BaseItemDto[] };
  takesFocus?: boolean;
  disabled?: boolean;
}

/** The "…" of a title's page on TV: what is done to it now and then. */
export const TVTitleMenu: React.FC<Props> = ({
  item,
  playedItem = item,
  isPlayedPending = false,
  episodes = [],
  season,
  takesFocus = false,
  disabled = false,
}) => {
  const { t } = useTranslation();
  const isOffline = useOfflineMode();
  const queryClient = useQueryClient();
  const { showOptions } = useTVOptionModal();
  const { openerRef, armFocusRestore, hasTVPreferredFocus } =
    useTVModalFocusRestore(undefined, takesFocus);

  const { isFavorite, toggleFavorite } = useFavorite(item);
  const togglePlayed = useMarkAsPlayed([playedItem]);
  const isPlayed = Boolean(playedItem.UserData?.Played);
  const { startShuffle } = useShuffleQueue();
  const openSyncPlay = useSyncPlaySheet();
  const { available: hasSyncPlay } = useSyncPlay();
  const requestMore = useSeerrSeriesRequest(item);
  const isSeries = item.Type === "Series";

  const options: TVOptionItem<() => void>[] = [];
  const add = (label: string, value: () => void, sublabel?: string) =>
    options.push({ label, sublabel, value, selected: false });
  // The sheet closes right after a choice, and what opens another screen has
  // to wait until it has. That screen gives the focus back here as well.
  const afterClosing = (run: () => void) => () =>
    deferToMicrotask(() => pressAsOpener(armFocusRestore, run));

  // Offline a show is only its downloads, with no id of its own to mark.
  if (!isSeries || !isOffline) {
    if (!isPlayedPending) {
      add(
        t(isPlayed ? "common.mark_as_not_played" : "common.mark_as_played"),
        () => void togglePlayed(!isPlayed),
      );
    }
    add(
      t(
        isFavorite
          ? "music.track_options.remove_from_favorites"
          : "music.track_options.add_to_favorites",
      ),
      toggleFavorite,
    );
  }
  // One episode is no shuffle, and a show of one season has no choice to make.
  const addShuffle = (items: BaseItemDto[], sublabel?: string) => {
    if (playableQueueItems(items).length < 2) return;
    add(
      t("player.shuffle"),
      afterClosing(() => void startShuffle(items, { isOffline })),
      sublabel,
    );
  };
  if (season && season.episodes.length < episodes.length) {
    addShuffle(season.episodes, season.name);
    addShuffle(episodes, t("player.entire_series"));
  } else {
    addShuffle(episodes);
  }
  if (!isOffline && hasSyncPlay && item.Type !== "Program") {
    // A group started from a page takes what the page shows as its queue.
    const ids = syncPlayQueueIds(isSeries ? episodes : [item]);
    add(
      t("syncplay.title"),
      afterClosing(() =>
        openSyncPlay(ids.length ? { ids, title: item.Name ?? "" } : undefined),
      ),
    );
  }
  if (isSeries && requestMore) {
    add(t("seerr.request_more"), afterClosing(requestMore));
  }
  if (!isOffline) {
    add(
      t("item_card.refresh"),
      () => void queryClient.invalidateQueries({ queryKey: ["item", item.Id] }),
    );
  }

  if (options.length === 0) return null;
  return (
    <TVTitleButton
      icon='more'
      accessibilityLabel={t("item_card.more_options")}
      refSetter={openerRef}
      hasTVPreferredFocus={hasTVPreferredFocus}
      disabled={disabled}
      onPress={() =>
        pressAsOpener(armFocusRestore, () =>
          showOptions({
            title: item.Name ?? "",
            options,
            cardWidth: TV_TITLE_MENU_CARD.width,
            cardHeight: TV_TITLE_MENU_CARD.height,
            onSelect: (run: () => void) => run(),
          }),
        )
      }
    />
  );
};
