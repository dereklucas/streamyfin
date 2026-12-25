import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { getShowApi } from "@jellyfin/sdk/lib/utils/api";
import { useQuery } from "@tanstack/react-query";
import { useAtomValue } from "jotai";
import { useMemo } from "react";
import { apiAtom, userAtom } from "@/providers/JellyfinProvider";
import { playableQueueItems } from "@/utils/playableQueueItems";
import { getSeriesPlaybackTarget } from "@/utils/seriesPlaybackTarget";

/**
 * The episode Play starts on a show's page: the one the server has next up,
 * which follows on from the last one watched. The server names none for a show
 * that is finished or was never started, nor can it offline; the episodes
 * decide then.
 */
export const useSeriesPlaybackTarget = (
  seriesId: string,
  episodes: readonly BaseItemDto[] | undefined,
  isOffline: boolean,
) => {
  const api = useAtomValue(apiAtom);
  const user = useAtomValue(userAtom);
  const canAsk = !isOffline && Boolean(api && user?.Id && seriesId);

  const { data: nextUp, isLoading } = useQuery({
    queryKey: ["nextUp", seriesId],
    queryFn: async () => {
      const response = await getShowApi(api!).getNextUp({
        userId: user!.Id,
        seriesId,
        limit: 1,
        fields: ["MediaSources", "MediaStreams", "Overview", "Trickplay"],
      });
      return response.data.Items ?? [];
    },
    enabled: canAsk,
    staleTime: 0,
  });

  const episode = useMemo(
    () =>
      (canAsk ? playableQueueItems(nextUp ?? [])[0] : undefined) ??
      getSeriesPlaybackTarget(playableQueueItems([...(episodes ?? [])])),
    [canAsk, nextUp, episodes],
  );

  // Until both are in, the button would name one episode and then another.
  const isSettled = episodes !== undefined && !(canAsk && isLoading);
  return { episode: isSettled ? episode : undefined, isSettled };
};
