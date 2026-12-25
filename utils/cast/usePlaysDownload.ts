import { useRemoteTarget } from "@/modules/mpv-player/src/cast";
import { useSyncPlay } from "@/providers/SyncPlayProvider";

/**
 * Whether Play opens an item's copy on this device: always when there is one,
 * unless it goes to a receiver or to a group, which both play from the server.
 */
export const usePlaysDownload = (isDownloaded: boolean): boolean => {
  const { target } = useRemoteTarget();
  const { enabled: inSyncPlayGroup } = useSyncPlay();
  return isDownloaded && !target && !inSyncPlayGroup;
};
