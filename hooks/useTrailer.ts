import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { getLibraryApi } from "@jellyfin/sdk/lib/utils/api";
import { useAtomValue } from "jotai";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Linking, Platform } from "react-native";
import { usePlayItem } from "@/hooks/usePlayItem";
import { apiAtom, userAtom } from "@/providers/JellyfinProvider";
import { writeErrorLog } from "@/utils/log";

/**
 * An Apple TV has no browser for a YouTube link, only YouTube's app, which
 * answers to its own scheme. Without the app this fails, and the caller says so.
 */
const openLink = (link: string) => {
  const video =
    Platform.isTV && Platform.OS === "ios"
      ? /(?:youtu\.be\/|[?&]v=)([\w-]+)/.exec(link)?.[1]
      : undefined;
  return Linking.openURL(
    video ? `youtube://www.youtube.com/watch?v=${video}` : link,
  );
};

/**
 * Plays a title's trailer: its own from the library, in the app's player, or
 * else the link its metadata carries. Undefined when it has neither.
 */
export const useTrailer = (
  item: BaseItemDto,
): (() => Promise<void>) | undefined => {
  const api = useAtomValue(apiAtom);
  const user = useAtomValue(userAtom);
  const playItem = usePlayItem();
  const { t } = useTranslation();
  const itemId = item.Id;
  const link = item.RemoteTrailers?.find((trailer) => trailer.Url)?.Url;
  const hasLocal = (item.LocalTrailerCount ?? 0) > 0;

  const open = useCallback(async () => {
    if (hasLocal && api && itemId) {
      try {
        const response = await getLibraryApi(api).getLocalTrailers({
          itemId,
          userId: user?.Id,
        });
        const trailer = response.data[0];
        if (trailer) {
          await playItem(trailer, { fromStart: true });
          return;
        }
      } catch (error) {
        writeErrorLog("The library's trailer could not be loaded", error);
      }
    }
    try {
      if (!link) throw new Error("No trailer link");
      await openLink(link);
    } catch (error) {
      writeErrorLog("The trailer could not be opened", error);
      Alert.alert(t("common.no_trailer_available"));
    }
  }, [hasLocal, api, itemId, user?.Id, playItem, link, t]);

  return hasLocal || link ? open : undefined;
};
