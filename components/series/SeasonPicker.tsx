import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { getShowApi } from "@jellyfin/sdk/lib/utils/api";
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { atom, useAtom } from "jotai";
import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TouchableOpacity, View } from "react-native";
import { HeaderIcon } from "@/components/common/HeaderIcon";
import {
  SeasonDropdown,
  type SeasonIndexState,
} from "@/components/series/SeasonDropdown";
import { SyncPlayQueueButton } from "@/components/syncplay/SyncPlayQueueButton";
import { EPISODE_CARD_FOOTER_HEIGHT } from "@/constants/TitlePage";
import { SEASON_ICON_SIZE } from "@/constants/Values";
import { useEpisodeAirLabels } from "@/hooks/useEpisodeAirLabels";
import { useSeerrSeriesRequest } from "@/hooks/useSeerrSeriesRequest";
import { playableQueueItems, useShuffleQueue } from "@/hooks/useShuffleQueue";
import { useDownload } from "@/providers/DownloadProvider";
import { apiAtom, userAtom } from "@/providers/JellyfinProvider";
import { useOfflineMode } from "@/providers/OfflineModeProvider";
import {
  buildOfflineSeasons,
  downloadsKeyPart,
  getDownloadedEpisodesForSeason,
  keepThroughDownloadRefresh,
} from "@/utils/downloads/offline-series";
import { episodeCode } from "@/utils/episodeLabel";
import {
  findRememberedSeason,
  replacementSeason,
} from "@/utils/seasonSelection";
import { runtimeTicksToMinutes } from "@/utils/time";
import { buildItemCards, type CardData } from "../cards/CardData";
import { CardPill } from "../cards/CardPill";
import { CardRow } from "../cards/CardRow";
import {
  SeasonDownloadedIcon,
  SeasonDownloadIcon,
} from "../common/DownloadIcons";
import { Text } from "../common/Text";
import { DownloadItems } from "../DownloadItem";
import { PlayedStatus } from "../PlayedStatus";
import { episodeRowState } from "./episodeRowState";

type Props = {
  item: BaseItemDto;
  initialSeasonIndex?: number;
  /** The episode Play starts, brought into view in its season. */
  playingId?: string;
  /** Told once the selected season's episodes are known (or failed). */
  onSettled?: () => void;
};

export const seasonIndexAtom = atom<SeasonIndexState>({});

export const SeasonPicker: React.FC<Props> = ({
  item,
  initialSeasonIndex,
  playingId,
  onSettled,
}) => {
  const [api] = useAtom(apiAtom);
  const [user] = useAtom(userAtom);
  const [seasonIndexState, setSeasonIndexState] = useAtom(seasonIndexAtom);
  const { t } = useTranslation();
  const isOffline = useOfflineMode();
  const requestMore = useSeerrSeriesRequest(item);
  const { getDownloadedItems, refreshKey } = useDownload();
  const { startShuffle } = useShuffleQueue();

  const seasonIndex = useMemo(
    () => seasonIndexState[item.Id ?? ""],
    [item, seasonIndexState],
  );

  const seasonsKey = [
    "seasons",
    item.Id,
    isOffline,
    downloadsKeyPart(isOffline, refreshKey),
  ];
  const seasonsQuery = useQuery({
    queryKey: seasonsKey,
    placeholderData: keepThroughDownloadRefresh(seasonsKey),
    queryFn: async () => {
      if (isOffline) {
        return buildOfflineSeasons(getDownloadedItems(), item.Id!);
      }

      if (!api || !user?.Id || !item.Id) return [];
      const response = await getShowApi(api).getSeasons({
        seriesId: item.Id,
        userId: user.Id,
        fields: [
          "ItemCounts",
          "PrimaryImageAspectRatio",
          "CanDelete",
          "MediaSourceCount",
        ],
      });

      return response.data.Items || [];
    },
    staleTime: isOffline ? Infinity : 60,
    enabled: isOffline || (!!api && !!user?.Id && !!item.Id),
  });
  const { data: seasons = [] } = seasonsQuery;

  // The remembered season can go away under the page: offline, deleting its
  // last downloaded episode removes it from the list. SeasonDropdown only
  // picks a season while none is remembered, so without this the page stays
  // on a season it can no longer show.
  useEffect(() => {
    if (!item.Id) return;
    const replacement = replacementSeason(seasons, seasonIndex);
    if (replacement === undefined) return;
    setSeasonIndexState((prev) => ({ ...prev, [item.Id!]: replacement }));
  }, [item.Id, seasons, seasonIndex, setSeasonIndexState]);

  const selectedSeasonId: string | null = useMemo(
    () => findRememberedSeason(seasons, seasonIndex)?.Id ?? null,
    [seasons, seasonIndex],
  );

  // For offline mode, we use season index number instead of ID
  const selectedSeasonNumber = useMemo(() => {
    if (!isOffline) return null;
    return findRememberedSeason(seasons, seasonIndex)?.IndexNumber ?? null;
  }, [isOffline, seasons, seasonIndex]);

  const episodesKey = [
    "episodes",
    item.Id,
    isOffline ? selectedSeasonNumber : selectedSeasonId,
    isOffline,
    downloadsKeyPart(isOffline, refreshKey),
  ];
  const episodesQuery = useQuery({
    queryKey: episodesKey,
    placeholderData: keepThroughDownloadRefresh(episodesKey),
    queryFn: async () => {
      if (isOffline) {
        return getDownloadedEpisodesForSeason(
          getDownloadedItems(),
          item.Id!,
          selectedSeasonNumber!,
        );
      }

      if (!api || !user?.Id || !item.Id || !selectedSeasonId) {
        return [];
      }

      const res = await getShowApi(api).getEpisodes({
        seriesId: item.Id,
        userId: user.Id,
        seasonId: selectedSeasonId,
        enableUserData: true,
        fields: ["MediaSources", "MediaStreams", "Overview", "Trickplay"],
      });

      if (res.data.TotalRecordCount === 0)
        console.warn(
          "No episodes found for season with ID ~",
          selectedSeasonId,
        );

      return res.data.Items;
    },
    staleTime: isOffline ? Infinity : 0,
    enabled: isOffline
      ? !!item.Id && selectedSeasonNumber !== null
      : !!api && !!user?.Id && !!item.Id && !!selectedSeasonId,
  });
  const { data: episodes } = episodesQuery;
  // SeasonDropdown picks the default season in an effect, a render after the
  // seasons arrive: until a season is on screen, its episodes are not asked for.
  const awaitingSeason =
    seasons.length > 0 &&
    (isOffline ? selectedSeasonNumber === null : selectedSeasonId === null);
  const episodeRow = episodeRowState(
    seasonsQuery,
    episodesQuery,
    awaitingSeason,
  );

  useEffect(() => {
    if (episodeRow !== "loading") onSettled?.();
  }, [episodeRow, onSettled]);

  const episodeById = useMemo(
    () => new Map((episodes ?? []).map((e) => [e.Id, e])),
    [episodes],
  );

  // Episodes here keep their own still rather than the series poster, and say
  // their number and length: whose they are, the page does.
  const episodeCards = useMemo(
    () =>
      buildItemCards(episodes ?? [], {
        api,
        kind: "wide",
        useEpisodePoster: true,
      }).map((card) => {
        const episode = episodeById.get(card.id);
        return {
          ...card,
          title: episode?.Name ?? card.title,
          subtitle: [
            episode && episodeCode(episode, ":"),
            episode?.RunTimeTicks &&
              runtimeTicksToMinutes(episode.RunTimeTicks),
          ]
            .filter(Boolean)
            .join(", "),
        };
      }),
    [episodes, api, episodeById],
  );

  // Offline everything on the page is a download, and nothing needs the mark.
  const downloadedIds = useMemo(
    () =>
      new Set(
        isOffline ? [] : getDownloadedItems().map(({ item: { Id } }) => Id),
      ),
    [isOffline, getDownloadedItems, refreshKey],
  );

  // The page menu's Shuffle takes the whole show; this one, the open season.
  // Counted the way the queue is built: placeholders for missing episodes
  // have nothing to play, and one playable episode is no shuffle.
  const canShuffleSeason =
    episodeRow !== "loading" && playableQueueItems(episodes ?? []).length > 1;

  const { availabilityLabel } = useEpisodeAirLabels();
  const slots = useMemo(
    () => ({
      // An episode the library has no file for says so, rather than looking
      // like one that plays.
      overlay: (card: CardData) => {
        const label = availabilityLabel(episodeById.get(card.id));
        if (label) return <CardPill label={label} />;
        if (!downloadedIds.has(card.id)) return null;
        return (
          <View
            testID={`episode-downloaded-${card.id}`}
            pointerEvents='none'
            className='absolute left-2 bottom-2'
          >
            <HeaderIcon name='downloaded' size={SEASON_ICON_SIZE} />
          </View>
        );
      },
    }),
    [episodeById, downloadedIds, availabilityLabel],
  );

  return (
    <View>
      <View
        className='flex flex-row flex-wrap justify-start items-center px-4 mb-2'
        style={{ gap: 8 }}
      >
        <Text
          brandRole='heading'
          accessibilityRole='header'
          className='text-lg font-bold text-neutral-100'
        >
          {t("item_card.episodes")}
        </Text>
        <SeasonDropdown
          item={item}
          seasons={seasons}
          initialSeasonIndex={initialSeasonIndex}
          state={seasonIndexState}
          onSelect={(season) => {
            if (!item.Id) return;
            setSeasonIndexState((prev) => ({
              ...prev,
              [item.Id!]: season.IndexNumber ?? season.Name,
            }));
          }}
        />
        {episodes?.length && !isOffline ? (
          <View className='flex flex-row items-center' style={{ gap: 8 }}>
            <DownloadItems
              title={t("item_card.download.download_season")}
              className='ml-2'
              items={episodes || []}
              MissingDownloadIconComponent={SeasonDownloadIcon}
              DownloadedIconComponent={SeasonDownloadedIcon}
            />
            <PlayedStatus items={episodes || []} />
            <SyncPlayQueueButton items={episodes || []} variant='icon' />
          </View>
        ) : null}
        {/* Unlike the buttons above, shuffling needs no server. */}
        {canShuffleSeason ? (
          <TouchableOpacity
            accessibilityRole='button'
            accessibilityLabel={t("player.shuffle_season")}
            onPress={() => startShuffle(episodes ?? [], { isOffline })}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <HeaderIcon name='shuffle' size={SEASON_ICON_SIZE} />
          </TouchableOpacity>
        ) : null}
        {requestMore && (
          <TouchableOpacity
            onPress={requestMore}
            accessibilityRole='button'
            accessibilityLabel={t("seerr.request_more")}
            className='ml-auto flex-row items-center px-2'
            style={{ minHeight: 44 }}
          >
            <Image
              source={require("@/assets/icons/seerr-logo.svg")}
              style={{ width: 18, height: 18 }}
            />
            <Text numberOfLines={1} className='ml-1.5 text-xs font-semibold'>
              {t("seerr.request_more")}
            </Text>
          </TouchableOpacity>
        )}
      </View>
      <CardRow
        kind='wide'
        items={episodes ?? []}
        cards={episodeCards}
        slots={slots}
        textPlacement='below'
        footerHeight={EPISODE_CARD_FOOTER_HEIGHT}
        // Another season is another row: it starts at its first episode.
        key={selectedSeasonId ?? selectedSeasonNumber ?? "none"}
        scrollToId={playingId}
        loading={episodeRow === "loading"}
        emptyText={
          episodeRow === "failed"
            ? t("item_card.episodes_load_failed")
            : t("item_card.no_episodes_for_this_season")
        }
        enableActionSheet
      />
    </View>
  );
};
