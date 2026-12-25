import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { useAtomValue } from "jotai";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Platform, View } from "react-native";
import { HEADER_ICON_SIZE } from "@/components/common/HeaderButton";
import { HeaderIcon } from "@/components/common/HeaderIcon";
import {
  type ActionOption,
  PlatformDropdown,
} from "@/components/PlatformDropdown";
import { RemoteSessionModal } from "@/components/PlayInRemoteSession";
import {
  WatchlistSheet,
  type WatchlistSheetRef,
} from "@/components/watchlists/WatchlistSheet";
import { SHEET_SWAP_DELAY } from "@/constants/Values";
import { useFavorite } from "@/hooks/useFavorite";
import { useMarkAsPlayed } from "@/hooks/useMarkAsPlayed";
import { useShuffleQueue } from "@/hooks/useShuffleQueue";
import { useSyncPlaySheet } from "@/hooks/useSyncPlaySheet";
import { useStreamystatsEnabled } from "@/hooks/useWatchlists";
import { userAtom } from "@/providers/JellyfinProvider";
import { useSyncPlay } from "@/providers/SyncPlayProvider";
import { useSettings } from "@/utils/atoms/settings";
import { canPlayInRemoteSession } from "@/utils/jellyfin/media/isPlayableItem";
import { playableQueueItems } from "@/utils/playableQueueItems";
import { syncPlayQueueIds } from "@/utils/syncplay/queueItems";

interface Props {
  item: BaseItemDto;
  /** What the watched mark goes on, when a version keeps its own. */
  playedItem?: BaseItemDto;
  /** The state of that version is on its way: a mark would miss it. */
  isPlayedPending?: boolean;
  /** Every episode, on a show's page. */
  episodes?: BaseItemDto[];
  isOffline: boolean;
}

/**
 * The "…" of a title's page: what is done to it now and then. The header has
 * room for the output, the download and this, whatever the screen.
 */
export const TitleMenu: React.FC<Props> = ({
  item,
  playedItem = item,
  isPlayedPending = false,
  episodes,
  isOffline,
}) => {
  const { t } = useTranslation();
  const { settings } = useSettings();
  const user = useAtomValue(userAtom);
  const [open, setOpen] = useState(false);
  const [choosingSession, setChoosingSession] = useState(false);
  const watchlistSheet = useRef<WatchlistSheetRef>(null);

  const { isFavorite, toggleFavorite } = useFavorite(item);
  const togglePlayed = useMarkAsPlayed([playedItem]);
  const isPlayed = Boolean(playedItem.UserData?.Played);
  const { startShuffle } = useShuffleQueue();
  const openSyncPlay = useSyncPlaySheet();
  const { available: hasSyncPlay } = useSyncPlay();
  const hasStreamystats = useStreamystatsEnabled();

  const isSeries = item.Type === "Series";
  // Counted the way the queue is built: a series of placeholders for missing
  // episodes has nothing to shuffle, and one episode is no shuffle.
  const canShuffle = playableQueueItems(episodes ?? []).length > 1;

  const options: ActionOption[] = [];
  const add = (
    label: string,
    systemImage: ActionOption["systemImage"],
    onPress: () => void,
    disabled = false,
  ) => options.push({ type: "action", label, systemImage, onPress, disabled });

  // Offline a show is only its downloads, with no id of its own to mark.
  if (!isSeries || !isOffline) {
    add(
      t(isPlayed ? "common.mark_as_not_played" : "common.mark_as_played"),
      isPlayed ? "checkmark.circle.fill" : "checkmark.circle",
      () => void togglePlayed(!isPlayed),
      isPlayedPending,
    );
    add(
      t(
        isFavorite
          ? "music.track_options.remove_from_favorites"
          : "music.track_options.add_to_favorites",
      ),
      isFavorite ? "heart.slash" : "heart",
      toggleFavorite,
    );
  }
  if (canShuffle) {
    add(
      t("player.shuffle"),
      "shuffle",
      () => void startShuffle(episodes ?? [], { isOffline }),
    );
  }
  if (!isOffline && hasSyncPlay) {
    // A group started from a page takes what the page shows as its queue.
    const ids = syncPlayQueueIds(episodes ?? [item]);
    const openGroup = () =>
      openSyncPlay(ids.length ? { ids, title: item.Name ?? "" } : undefined);
    add(t("syncplay.title"), "person.2", () => {
      // On Android this menu is itself the app's one sheet, and has to be gone
      // before the next takes its place.
      if (Platform.OS === "android") setTimeout(openGroup, SHEET_SWAP_DELAY);
      else openGroup();
    });
  }
  if (
    !isOffline &&
    canPlayInRemoteSession(item) &&
    user?.Policy?.IsAdministrator &&
    !settings.hideRemoteSessionButton
  ) {
    add(t("item_card.play_on_another_device"), "play.rectangle", () =>
      setChoosingSession(true),
    );
  }
  if (!isOffline && hasStreamystats && !settings.hideWatchlistsTab) {
    add(t("item_card.streamystats_watchlists"), "list.star", () =>
      watchlistSheet.current?.open(item),
    );
  }

  if (options.length === 0) return null;
  return (
    <View>
      <PlatformDropdown
        open={open}
        onOpenChange={setOpen}
        title={item.Name ?? undefined}
        accessibilityLabel={t("item_card.more_options")}
        trigger={
          <View style={{ height: HEADER_ICON_SIZE, width: HEADER_ICON_SIZE }}>
            <HeaderIcon name='more' />
          </View>
        }
        groups={[{ options }]}
      />
      {choosingSession && (
        <RemoteSessionModal
          item={item}
          visible
          onClose={() => setChoosingSession(false)}
        />
      )}
      {hasStreamystats && <WatchlistSheet ref={watchlistSheet} />}
    </View>
  );
};
