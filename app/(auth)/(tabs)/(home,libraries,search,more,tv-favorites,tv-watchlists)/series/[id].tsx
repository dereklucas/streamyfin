import { useLocalSearchParams, useNavigation } from "expo-router";
import { useAtom } from "jotai";
import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Platform, useWindowDimensions, View } from "react-native";
import { OutputButton } from "@/components/cast/OutputButton";
import {
  SingleItemDownloadedIcon,
  SingleItemDownloadIcon,
} from "@/components/common/DownloadIcons";
import { HeaderButtonGroup } from "@/components/common/HeaderButton";
import { Image } from "@/components/common/ServerImage";
import { DownloadItems } from "@/components/DownloadItem";
import { ItemCredits } from "@/components/item/ItemCredits";
import { ItemPeopleSections } from "@/components/item/ItemPeopleSections";
import { ParallaxScrollView } from "@/components/ParallaxPage";
import { SimilarItems } from "@/components/SimilarItems";
import {
  SeasonPicker,
  seasonIndexAtom,
} from "@/components/series/SeasonPicker";
import { TVSeriesPage } from "@/components/series/TVSeriesPage";
import { useSeriesQueries } from "@/components/series/useSeriesQueries";
import { ShowPlayButton } from "@/components/title/ShowPlayButton";
import { TitleActions } from "@/components/title/TitleActions";
import { TitleLogo } from "@/components/title/TitleLogo";
import { TitleMenu } from "@/components/title/TitleMenu";
import { TitleStyle } from "@/components/title/TitleStyle";
import { useLeaveWhenGone } from "@/hooks/useLeaveWhenGone";
import { useRevealWhenReady } from "@/hooks/useRevealWhenReady";
import { useSeriesPlaybackTarget } from "@/hooks/useSeriesPlaybackTarget";
import { useTitleColor } from "@/hooks/useTitleColor";
import { apiAtom } from "@/providers/JellyfinProvider";
import { OfflineModeProvider } from "@/providers/OfflineModeProvider";
import { getItemImageUrl } from "@/utils/jellyfin/image/getItemImageUrl";
import { storage } from "@/utils/mmkv";
import { detailHeaderHeight } from "@/utils/tabletLayout";

/** The longest the show page's body waits for its sections before showing. */
const SHOW_PAGE_REVEAL_TIMEOUT_MS = 2500;

// Height of the backdrop header on a phone, in layout points.
const HEADER_HEIGHT = 400;

const page: React.FC = () => {
  const navigation = useNavigation();
  const { t } = useTranslation();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const headerHeight = detailHeaderHeight(
    { width: windowWidth, height: windowHeight },
    HEADER_HEIGHT,
  );
  const params = useLocalSearchParams();
  const {
    id: seriesId,
    seasonIndex,
    offline: offlineParam,
  } = params as {
    id: string;
    seasonIndex?: string;
    offline?: string;
  };

  const isOffline = offlineParam === "true";
  const [, setSeasonIndexState] = useAtom(seasonIndexAtom);
  const processedSeasonRequest = useRef<string | null>(null);
  const requestedSeasonIndex = useMemo(() => {
    if (seasonIndex === undefined) return undefined;
    const requested = Number(seasonIndex);
    return Number.isFinite(requested) ? requested : undefined;
  }, [seasonIndex]);

  const [api] = useAtom(apiAtom);

  // The series and its episodes, from the server or, offline, from the
  // downloads. Covered by components/series/useSeriesQueries.test.tsx.
  const { item, allEpisodes, isLoading } = useSeriesQueries(
    seriesId,
    isOffline,
  );

  const { episode: nextEpisode, isSettled: isNextSettled } =
    useSeriesPlaybackTarget(seriesId, allEpisodes, isOffline);
  const titleColor = useTitleColor(item, nextEpisode ?? allEpisodes?.[0]);

  // Offline, the series is nothing but its downloaded episodes, so the series
  // query answers null once the last one is deleted. There is nothing left to
  // show here: go back to the downloads instead of leaving an empty screen.
  useLeaveWhenGone(isOffline && item === null);

  // The body (the season and its episodes) fills in from several requests, each
  // moving the rest as it landed. It stays invisible, loading, until they have
  // settled, then shows whole (hooks/useRevealWhenReady).
  const [seasonSettled, setSeasonSettled] = useState(false);
  const onSeasonSettled = useCallback(() => setSeasonSettled(true), []);
  const bodyRevealed = useRevealWhenReady(
    [isNextSettled, seasonSettled],
    SHOW_PAGE_REVEAL_TIMEOUT_MS,
  );

  // For offline mode, use stored base64 image
  const base64Image = useMemo(() => {
    if (isOffline) {
      return storage.getString(seriesId);
    }
    return null;
  }, [isOffline, seriesId]);

  const backdropUrl = useMemo(() => {
    if (isOffline && base64Image) {
      return `data:image/jpeg;base64,${base64Image}`;
    }
    return getItemImageUrl(api, item, "backdrop", {
      width: windowWidth,
      height: headerHeight,
    });
  }, [isOffline, base64Image, api, item, windowWidth, headerHeight]);

  useEffect(() => {
    if (requestedSeasonIndex === undefined) {
      processedSeasonRequest.current = null;
      return;
    }
    if (allEpisodes === undefined) return;

    const requestKey = `${seriesId}:${requestedSeasonIndex}`;
    if (processedSeasonRequest.current === requestKey) return;
    processedSeasonRequest.current = requestKey;

    const seasonExists = allEpisodes.some(
      (episode) => episode.ParentIndexNumber === requestedSeasonIndex,
    );
    if (!seasonExists) return;

    setSeasonIndexState((state) => {
      if (state[seriesId] === requestedSeasonIndex) return state;
      return { ...state, [seriesId]: requestedSeasonIndex };
    });
  }, [allEpisodes, requestedSeasonIndex, seriesId, setSeasonIndexState]);

  const initialSeasonIndex =
    requestedSeasonIndex ?? nextEpisode?.ParentIndexNumber ?? undefined;

  useEffect(() => {
    // The TV page has these as buttons of its own.
    if (Platform.isTV) return;
    navigation.setOptions({
      headerRight: () =>
        !isLoading && item && allEpisodes && allEpisodes.length > 0 ? (
          <HeaderButtonGroup>
            {!isOffline && (
              <>
                <OutputButton offline={isOffline} />
                <DownloadItems
                  size='large'
                  title={t("item_card.download.download_series")}
                  items={allEpisodes}
                  MissingDownloadIconComponent={SingleItemDownloadIcon}
                  DownloadedIconComponent={SingleItemDownloadedIcon}
                />
              </>
            )}
            <TitleMenu
              item={item}
              episodes={allEpisodes}
              isOffline={isOffline}
            />
          </HeaderButtonGroup>
        ) : null,
    });
  }, [allEpisodes, isLoading, item, isOffline, navigation, t]);

  if (!item) return null;

  // TV version
  if (Platform.isTV) {
    return (
      <OfflineModeProvider isOffline={isOffline}>
        <TVSeriesPage
          item={item}
          allEpisodes={allEpisodes}
          nextEpisode={nextEpisode}
          initialSeasonIndex={initialSeasonIndex}
        />
      </OfflineModeProvider>
    );
  }

  return (
    <OfflineModeProvider isOffline={isOffline}>
      <TitleStyle accent={titleColor}>
        <ParallaxScrollView
          headerHeight={headerHeight}
          headerImage={
            backdropUrl ? (
              <Image
                source={{
                  uri: backdropUrl,
                }}
                style={{
                  width: "100%",
                  height: "100%",
                }}
              />
            ) : (
              <View
                style={{
                  width: "100%",
                  height: "100%",
                  backgroundColor: "#1a1a1a",
                }}
              />
            )
          }
          logo={<TitleLogo item={item} />}
        >
          <View className='flex flex-col pt-2'>
            <TitleActions
              item={item}
              playing={nextEpisode}
              episodes={allEpisodes}
            >
              <ShowPlayButton
                episode={nextEpisode}
                isSettled={isNextSettled}
                color={titleColor}
              />
            </TitleActions>
            <View style={{ opacity: bodyRevealed ? 1 : 0 }}>
              {/* It opens on the next episode's season, so it waits for it. */}
              {allEpisodes !== undefined && (isNextSettled || bodyRevealed) && (
                <SeasonPicker
                  item={item}
                  initialSeasonIndex={initialSeasonIndex}
                  playingId={nextEpisode?.Id}
                  onSettled={onSeasonSettled}
                />
              )}
            </View>
            {!isOffline && <SimilarItems item={item} className='mt-4 mb-4' />}
            <ItemCredits people={item.People} className='px-4 mb-4' />
            <ItemPeopleSections item={item} />
          </View>
        </ParallaxScrollView>
      </TitleStyle>
    </OfflineModeProvider>
  );
};

export default page;
