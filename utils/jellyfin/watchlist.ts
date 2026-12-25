import type { Api } from "@jellyfin/sdk";
import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { getLibraryApi, getPlaylistApi } from "@jellyfin/sdk/lib/utils/api";
import { isAxiosError } from "axios";
import { WATCHLIST_PLAYLIST_NAME } from "@/constants/Watchlist";

export interface WatchlistEntry {
  /** The entry in the playlist, which is what gets removed. */
  entryId: string;
  itemId: string;
  seriesId?: string;
}

export interface Watchlist {
  /** Null until the first title is saved: the playlist is made then. */
  playlistId: string | null;
  entries: WatchlistEntry[];
}

/**
 * Only a playlist's owner may read who it is shared with, an administrator
 * included: without the check an administrator, who sees and can edit
 * everyone's public playlists, would save into someone else's.
 */
const isOwnPlaylist = async (api: Api, playlistId: string) => {
  try {
    await getPlaylistApi(api).getPlaylistUsers({ playlistId });
    return true;
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 403) return false;
    // A server without the endpoint has only private playlists.
    if (isAxiosError(error) && error.response?.status === 404) return true;
    throw error;
  }
};

const findPlaylistId = async (api: Api, userId: string) => {
  const response = await getLibraryApi(api).getItems({
    userId,
    recursive: true,
    includeItemTypes: ["Playlist"],
    // The oldest wins, on every device, if there ever are two.
    sortBy: ["DateCreated"],
    sortOrder: ["Ascending"],
  });
  for (const { Id, Name } of response.data.Items ?? []) {
    if (
      Id &&
      Name === WATCHLIST_PLAYLIST_NAME &&
      (await isOwnPlaylist(api, Id))
    )
      return Id;
  }
  return null;
};

export const loadWatchlist = async (
  api: Api,
  userId: string,
): Promise<Watchlist> => {
  const playlistId = await findPlaylistId(api, userId);
  if (!playlistId) return { playlistId, entries: [] };
  const response = await getPlaylistApi(api).getPlaylistItems({
    playlistId,
    userId,
    enableImages: false,
    enableUserData: false,
  });
  return {
    playlistId,
    entries: (response.data.Items ?? []).flatMap((item) =>
      item.Id && item.PlaylistItemId
        ? [
            {
              entryId: item.PlaylistItemId,
              itemId: item.Id,
              seriesId: item.SeriesId ?? undefined,
            },
          ]
        : [],
    ),
  };
};

/** The title a page saves: an episode stands for its show. */
export const watchlistTitleId = (item: BaseItemDto): string | undefined =>
  (item.Type === "Episode" ? item.SeriesId : undefined) ?? item.Id;

export const entriesOf = (
  watchlist: Watchlist | undefined,
  titleId?: string,
) =>
  titleId
    ? (watchlist?.entries ?? []).filter(
        (entry) => entry.itemId === titleId || entry.seriesId === titleId,
      )
    : [];

/**
 * Puts a title on the user's watchlist, or takes it off. `itemId` is what goes
 * into the playlist. For a show it is one of its episodes: Jellyfin takes a
 * show apart and would add every episode it has.
 *
 * Reads the playlist first: what the page knows may be older than a change
 * made on another device, and a second playlist or entry would stay.
 */
export const saveToWatchlist = async (
  api: Api,
  userId: string,
  {
    titleId,
    itemId,
    saved,
  }: { titleId: string; itemId: string; saved: boolean },
): Promise<void> => {
  const watchlist = await loadWatchlist(api, userId);
  const { playlistId } = watchlist;
  const present = entriesOf(watchlist, titleId);
  const playlists = getPlaylistApi(api);

  if (!saved) {
    if (!playlistId || present.length === 0) return;
    await playlists.removeItemFromPlaylist({
      playlistId,
      entryIds: present.map((entry) => entry.entryId),
    });
    return;
  }
  if (present.length > 0) return;
  if (playlistId) {
    await playlists.addItemToPlaylist({ playlistId, ids: [itemId], userId });
    return;
  }
  await playlists.createPlaylist({
    createPlaylistDto: {
      Name: WATCHLIST_PLAYLIST_NAME,
      Ids: [itemId],
      UserId: userId,
      MediaType: "Video",
      IsPublic: false,
    },
  });
};

const WATCHLIST_TYPES = new Set(["Movie", "Series", "Episode", "Video"]);

/** The kinds a watchlist takes: something to watch, not a folder of it. */
export const canWatchlist = (item: BaseItemDto): boolean =>
  WATCHLIST_TYPES.has(item.Type ?? "");
