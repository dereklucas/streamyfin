import type {
  BaseItemDto,
  MediaSourceInfo,
} from "@jellyfin/sdk/lib/generated-client/models";
import { useNavigation } from "expo-router";
import React, { useEffect, useState } from "react";
import { Platform, useWindowDimensions, View } from "react-native";
import { type Bitrate } from "@/components/BitrateSelector";
import { OutputButton } from "@/components/cast/OutputButton";
import { HeaderButtonGroup } from "@/components/common/HeaderButton";
import { ItemImage } from "@/components/common/ItemImage";
import { DownloadSingleItem } from "@/components/DownloadItem";
import { ItemCollections } from "@/components/ItemCollections";
import { ItemCredits } from "@/components/item/ItemCredits";
import { ItemPeopleSections } from "@/components/item/ItemPeopleSections";
import { MediaSourceButton } from "@/components/MediaSourceButton";
import { ParallaxScrollView } from "@/components/ParallaxPage";
import { PlayButton } from "@/components/PlayButton";
import { SimilarItems } from "@/components/SimilarItems";
import { CurrentSeries } from "@/components/series/CurrentSeries";
import { SeasonEpisodesCarousel } from "@/components/series/SeasonEpisodesCarousel";
import { SyncPlayQueueButton } from "@/components/syncplay/SyncPlayQueueButton";
import { EpisodeHeading } from "@/components/title/EpisodeHeading";
import { TitleActions } from "@/components/title/TitleActions";
import { TitleLogo } from "@/components/title/TitleLogo";
import { TitleMenu } from "@/components/title/TitleMenu";
import { TitleStyle } from "@/components/title/TitleStyle";
import { TITLE_BUTTON_BACKGROUND } from "@/constants/TitlePage";
import { useCompleteItemHandoff } from "@/hooks/useCompleteItemHandoff";
import useDefaultPlaySettings from "@/hooks/useDefaultPlaySettings";
import { useOrientation } from "@/hooks/useOrientation";
import { useRevealWhenReady } from "@/hooks/useRevealWhenReady";
import { useSafeAreaInsets } from "@/hooks/useSafeAreaInsets";
import { useTitleColor } from "@/hooks/useTitleColor";
import { useVersionItemState } from "@/hooks/useVersionItem";
import * as ScreenOrientation from "@/packages/expo-screen-orientation";
import { useDownload } from "@/providers/DownloadProvider";
import { useOfflineMode } from "@/providers/OfflineModeProvider";
import { useSettings } from "@/utils/atoms/settings";
import { usePlaysDownload } from "@/utils/cast/usePlaysDownload";
import { resolveItemImage } from "@/utils/jellyfin/image/resolveItemImage";
import { hasNoSource } from "@/utils/jellyfin/media/isPlayableItem";
import { detailHeaderHeight, isTabletWindow } from "@/utils/tabletLayout";
import { ItemTechnicalDetails } from "./ItemTechnicalDetails";

const ItemContentTV = Platform.isTV
  ? require("./ItemContent.tv").ItemContentTV
  : null;

// Header heights, in layout points.
const HEADER_HEIGHT = 350;
const MOVIE_HEADER_HEIGHT = 500;
const LANDSCAPE_HEADER_HEIGHT = 230;

export type SelectedOptions = {
  bitrate: Bitrate;
  mediaSource: MediaSourceInfo | undefined;
  audioIndex: number | undefined;
  subtitleIndex: number;
};

interface ItemContentProps {
  item?: BaseItemDto | null;
  itemWithSources?: BaseItemDto | null;
  isLoading?: boolean;
}

// Mobile-specific implementation
/** The longest the item page waits for its media sources before showing. */
const ITEM_PAGE_REVEAL_TIMEOUT_MS = 2500;

const ItemContentMobile: React.FC<ItemContentProps> = ({
  item,
  itemWithSources,
}) => {
  const isOffline = useOfflineMode();
  const { getDownloadedItemById } = useDownload();
  // A download pins the tracks it was pulled with, and only the record knows
  // them: resolving against the server media source hands back an index for a
  // stream the local file may not contain.
  const downloadedTracks =
    isOffline && item?.Id
      ? getDownloadedItemById(item.Id)?.userData
      : undefined;
  const { settings } = useSettings();
  const { orientation } = useOrientation();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  const titleColor = useTitleColor(item);

  const [headerHeight, setHeaderHeight] = useState(HEADER_HEIGHT);
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const windowSize = { width: windowWidth, height: windowHeight };
  const isTablet = isTabletWindow(windowSize);

  // The header image is requested for the portrait header in either
  // orientation. The orientation settles a render after mount, so a request
  // sized by the live header would be sent twice, and the portrait header is
  // the taller one: an image that covers it covers the landscape one too.
  // A tablet's header comes from the window alone, right from the first render.
  const headerImageHeight = detailHeaderHeight(
    windowSize,
    item?.Type === "Movie" ? MOVIE_HEADER_HEIGHT : HEADER_HEIGHT,
  );

  const [selectedOptions, setSelectedOptions] = useState<
    SelectedOptions | undefined
  >(undefined);

  // On Jellyfin 12 each version keeps its own resume point and played state.
  // A downloaded item keeps the page as it was: Play can open the download,
  // whose position is the item's, not the selected version's.
  const isDownloaded = !!item?.Id && !!getDownloadedItemById(item.Id);
  // Play opens the copy on this device: a quality or a track picked for the
  // stream would change nothing.
  const playsDownload = usePlaysDownload(isDownloaded);
  const { versionItem, isPending: isVersionPending } = useVersionItemState(
    item,
    itemWithSources?.MediaSources,
    isDownloaded ? undefined : selectedOptions?.mediaSource?.Id,
  );
  const { handoffItem: playButtonItem, loadCompleteItem } =
    useCompleteItemHandoff(item, itemWithSources, versionItem, isOffline);

  // Use itemWithSources for play settings since it has MediaSources data
  const {
    defaultAudioIndex,
    defaultBitrate,
    defaultMediaSource,
    defaultSubtitleIndex,
  } = useDefaultPlaySettings(itemWithSources ?? item, settings);

  const hasLogo = resolveItemImage(item, "logo") !== null;

  // The media sources decide the technical details, which pushed everything
  // under them down as they landed.
  const bodyRevealed = useRevealWhenReady(
    [isOffline || itemWithSources !== undefined],
    ITEM_PAGE_REVEAL_TIMEOUT_MS,
  );

  // Needs to automatically change the selected to the default values for default indexes.
  useEffect(() => {
    setSelectedOptions(() => ({
      bitrate: defaultBitrate,
      mediaSource: defaultMediaSource ?? undefined,
      subtitleIndex:
        downloadedTracks?.subtitleStreamIndex ?? defaultSubtitleIndex ?? -1,
      audioIndex: downloadedTracks?.audioStreamIndex ?? defaultAudioIndex,
    }));
  }, [
    defaultAudioIndex,
    defaultBitrate,
    defaultSubtitleIndex,
    defaultMediaSource,
    downloadedTracks,
  ]);

  useEffect(() => {
    if (!Platform.isTV && itemWithSources) {
      navigation.setOptions({
        headerRight: () =>
          item && (
            <HeaderButtonGroup>
              <OutputButton offline={isOffline} />
              {item.Type !== "Program" && (
                <>
                  {/* Nothing to fetch for an item with no file. */}
                  {!hasNoSource(item) && (
                    <DownloadSingleItem item={itemWithSources} size='large' />
                  )}
                  {/* Until the selected version's own state is in, the
                      watched mark would go on the primary version instead. */}
                  <TitleMenu
                    item={item}
                    playedItem={versionItem ?? item}
                    isPlayedPending={isVersionPending}
                    isOffline={isOffline}
                  />
                </>
              )}
            </HeaderButtonGroup>
          ),
      });
    }
  }, [
    item,
    versionItem,
    isVersionPending,
    navigation,
    itemWithSources,
    isOffline,
  ]);

  useEffect(() => {
    if (item) {
      if (orientation !== ScreenOrientation.OrientationLock.PORTRAIT_UP)
        setHeaderHeight(LANDSCAPE_HEADER_HEIGHT);
      else if (item.Type === "Movie") setHeaderHeight(MOVIE_HEADER_HEIGHT);
      else setHeaderHeight(HEADER_HEIGHT);
    }
  }, [item, orientation]);

  if (!item || !selectedOptions) return null;

  return (
    <View
      className='flex-1 relative'
      style={{
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      <TitleStyle accent={titleColor}>
        <ParallaxScrollView
          className='flex-1'
          headerHeight={isTablet ? headerImageHeight : headerHeight}
          headerImage={
            <View style={[{ flex: 1 }]}>
              <ItemImage
                kind={
                  // A tablet's header is wider than it is tall: a movie's poster
                  // there is a strip out of its middle, logo or not.
                  item.Type === "Movie" &&
                  (hasLogo || (isTablet && item.BackdropImageTags?.length))
                    ? "backdrop"
                    : "primary"
                }
                item={item}
                width={windowWidth}
                height={headerImageHeight}
                style={{
                  width: "100%",
                  height: "100%",
                }}
              />
            </View>
          }
          logo={<TitleLogo item={item} />}
        >
          <View className='flex flex-col bg-transparent shrink pt-2'>
            {item.Type === "Episode" && <EpisodeHeading item={item} />}
            <TitleActions item={item} playing={playButtonItem ?? item}>
              <PlayButton
                selectedOptions={selectedOptions}
                item={playButtonItem ?? item}
                itemIsComplete={!!itemWithSources}
                loadCompleteItem={loadCompleteItem}
                color={titleColor}
                // The resume point shown is still the primary version's.
                disabled={isVersionPending}
              />
              <SyncPlayQueueButton
                items={[item]}
                color={TITLE_BUTTON_BACKGROUND}
                iconColor='white'
              />
              {!isOffline && !playsDownload && (
                <MediaSourceButton
                  selectedOptions={selectedOptions}
                  setSelectedOptions={setSelectedOptions}
                  item={itemWithSources}
                />
              )}
            </TitleActions>
            {/* Below the actions the page fills in from the item's season and
              its media sources: invisible until they settle, so it shows
              whole (hooks/useRevealWhenReady). */}
            <View style={{ opacity: bodyRevealed ? 1 : 0 }}>
              {item.Type === "Episode" && (
                <SeasonEpisodesCarousel item={item} />
              )}

              {item.Type !== "Program" && (
                <>
                  {item.Type === "Episode" && !isOffline && (
                    <CurrentSeries item={item} className='mb-2' />
                  )}

                  {!isOffline && <SimilarItems item={item} className='mb-4' />}

                  {!isOffline && <ItemCollections itemId={item.Id} />}
                </>
              )}

              <ItemCredits people={item.People} className='px-4 mb-4' />

              {item.Type !== "Program" && <ItemPeopleSections item={item} />}

              {/* The file comes last: it matters to few, and now and then. */}
              {!isOffline &&
                selectedOptions.mediaSource?.MediaStreams &&
                selectedOptions.mediaSource.MediaStreams.length > 0 && (
                  <ItemTechnicalDetails source={selectedOptions.mediaSource} />
                )}
            </View>
          </View>
        </ParallaxScrollView>
      </TitleStyle>
    </View>
  );
};

// Memoize the mobile component
const MemoizedItemContentMobile = React.memo(ItemContentMobile);

// Exported component that renders TV or mobile version based on platform
export const ItemContent: React.FC<ItemContentProps> = (props) => {
  if (Platform.isTV && ItemContentTV) {
    return <ItemContentTV {...props} />;
  }
  return <MemoizedItemContentMobile {...props} />;
};
