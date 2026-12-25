import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useAtomValue } from "jotai";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner-native";
import { useNetworkAwareQueryClient } from "@/hooks/useNetworkAwareQueryClient";
import { apiAtom, userAtom } from "@/providers/JellyfinProvider";
import {
  entriesOf,
  loadWatchlist,
  saveToWatchlist,
  watchlistTitleId,
} from "@/utils/jellyfin/watchlist";
import { writeErrorLog } from "@/utils/log";

/**
 * Whether a title is on the user's watchlist, and the switch for it. The
 * watchlist is a Jellyfin playlist, so other clients see it too.
 *
 * `episode` stands for a show in the playlist, see saveToWatchlist.
 */
export const useJellyfinWatchlist = (
  item: BaseItemDto,
  {
    episode,
    enabled = true,
  }: { episode?: BaseItemDto; enabled?: boolean } = {},
) => {
  const api = useAtomValue(apiAtom);
  const user = useAtomValue(userAtom);
  const queryClient = useNetworkAwareQueryClient();
  const { t } = useTranslation();
  const userId = user?.Id;
  const queryKey = ["jellyfinWatchlist", userId];

  const titleId = watchlistTitleId(item);
  const itemId = item.Type === "Series" ? episode?.Id : item.Id;

  const { data: watchlist } = useQuery({
    queryKey,
    queryFn: () => loadWatchlist(api!, userId!),
    enabled: enabled && Boolean(api && userId),
    staleTime: 60 * 1000,
  });

  const mutation = useMutation({
    mutationFn: async (saved: boolean) => {
      if (!api || !userId || !titleId || !itemId) return;
      await saveToWatchlist(api, userId, { titleId, itemId, saved });
    },
    onError: (error) => {
      writeErrorLog("The watchlist could not be updated", error);
      toast.error(t("item_card.watchlist_failed"));
    },
    // Awaited: the button shows the choice until the list says the same.
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  const { mutate, isPending, variables } = mutation;
  const isSaved = isPending
    ? Boolean(variables)
    : entriesOf(watchlist, titleId).length > 0;

  const toggle = useCallback(() => {
    if (!isPending) mutate(!isSaved);
  }, [isPending, isSaved, mutate]);

  return {
    isSaved,
    toggle,
    /** Nothing to press before it is known what a press would do. */
    isReady: Boolean(watchlist && titleId && itemId),
  };
};
