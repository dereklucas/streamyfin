import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { getLibraryApi } from "@jellyfin/sdk/lib/utils/api";
import { useAtomValue } from "jotai";
import { useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Linking, Platform } from "react-native";
import { usePlayItem } from "@/hooks/usePlayItem";
import { apiAtom, userAtom } from "@/providers/JellyfinProvider";
import { useOfflineMode } from "@/providers/OfflineModeProvider";
import type { MovieDetails, TvDetails } from "@/utils/seerr/types";
import { trailerUrlsToOpen } from "@/utils/trailers";

/** A remote trailer's link: Jellyfin's first remote trailer, or Seerr's. */
const remoteTrailerLink = (
  item: BaseItemDto | MovieDetails | TvDetails,
): string | undefined => {
  if ("RemoteTrailers" in item && item.RemoteTrailers?.[0]?.Url) {
    return item.RemoteTrailers[0].Url;
  }
  if ("relatedVideos" in item) {
    return item.relatedVideos?.find((v) => v.type === "Trailer")?.url;
  }
  return undefined;
};

/**
 * An item's trailer, and a way to play it: the trailer stored with the item
 * (Jellyfin's local trailers, "Movie (Year)-trailer.mkv" or a trailers
 * folder) in the app's own player when there is one, the remote trailer in
 * YouTube otherwise. Offline, the server cannot hand out a stored trailer.
 */
export const useTrailer = (item: BaseItemDto | MovieDetails | TvDetails) => {
  const { t } = useTranslation();
  const api = useAtomValue(apiAtom);
  const user = useAtomValue(userAtom);
  const isOffline = useOfflineMode();
  const playItem = usePlayItem();

  const itemId = "Id" in item ? item.Id : undefined;
  const hasLocal =
    !isOffline &&
    "LocalTrailerCount" in item &&
    (item.LocalTrailerCount ?? 0) > 0;
  const remoteLink = useMemo(() => remoteTrailerLink(item), [item]);

  const playLocal = useCallback(async (): Promise<boolean> => {
    if (!hasLocal || !api || !user?.Id || !itemId) return false;
    try {
      const { data } = await getLibraryApi(api).getLocalTrailers({
        itemId,
        userId: user.Id,
      });
      const trailer = data?.find((candidate) => candidate.Id);
      if (!trailer) return false;
      await playItem(trailer, { fromStart: true });
      return true;
    } catch {
      // The file may be gone since the item was loaded: try the remote one.
      return false;
    }
  }, [hasLocal, api, user?.Id, itemId, playItem]);

  const playTrailer = useCallback(async () => {
    if (await playLocal()) return;

    if (!remoteLink) {
      Alert.alert(t("common.no_trailer_available"));
      return;
    }
    const urls = trailerUrlsToOpen(remoteLink, {
      os: Platform.OS,
      isTV: Platform.isTV,
    });
    for (const url of urls) {
      try {
        await Linking.openURL(url);
        return;
      } catch {
        // Nothing handles this one: try the next.
      }
    }
    Alert.alert(
      t("common.trailer_needs_youtube_title"),
      t("common.trailer_needs_youtube_message"),
    );
  }, [playLocal, remoteLink, t]);

  return { hasTrailer: hasLocal || !!remoteLink, playTrailer };
};
