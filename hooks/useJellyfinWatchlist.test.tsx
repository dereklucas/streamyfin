import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { createStore, Provider as JotaiProvider } from "jotai";
import { toast } from "sonner-native";
import { apiAtom, userAtom } from "@/providers/JellyfinProvider";
import { makeApi } from "@/test-utils/jellyfinApi";
import { QueryWrapper } from "@/test-utils/queryWrapper";
import { useJellyfinWatchlist } from "./useJellyfinWatchlist";

jest.mock("@/providers/JellyfinProvider", () =>
  jest.requireActual("@/test-utils/jellyfinProvider").makeJellyfinAtomsModule(),
);
jest.mock("sonner-native", () => ({ toast: { error: jest.fn() } }));

type Playlist = {
  id: string;
  name: string;
  owned: boolean;
  entries: { Id: string; SeriesId?: string }[];
};

/** A server that keeps its playlists, so a change is read back. */
const makeServer = (playlists: Playlist[]) => {
  const api = makeApi();
  const { mock } = api;
  const at = (url?: string) =>
    playlists.find((playlist) => url?.includes(playlist.id))!;
  mock
    .onGet(/\/Playlists\/[^/]+\/Users(\?|$)/)
    .reply((config) => (at(config.url).owned ? [200, []] : [403]));
  mock.onGet(/\/Playlists\/[^/]+\/Items(\?|$)/).reply((config) => [
    200,
    {
      Items: at(config.url).entries.map((entry) => ({
        ...entry,
        PlaylistItemId: `entry-${entry.Id}`,
      })),
    },
  ]);
  mock.onPost(/\/Playlists\/[^/]+\/Items(\?|$)/).reply((config) => {
    at(config.url).entries.push(
      ...[
        config.params?.ids ??
          new URL(config.url!, "http://x").searchParams.get("ids"),
      ]
        .flat()
        .map((Id: string) => ({ Id })),
    );
    return [204];
  });
  mock.onDelete(/\/Playlists\/[^/]+\/Items(\?|$)/).reply((config) => {
    const removed = decodeURIComponent(
      `${config.url}${JSON.stringify(config.params ?? {})}`,
    );
    const playlist = at(config.url);
    playlist.entries = playlist.entries.filter(
      (entry) => !removed.includes(`entry-${entry.Id}`),
    );
    return [204];
  });
  mock.onPost(/\/Playlists(\?|$)/).reply((config) => {
    const body = JSON.parse(config.data);
    playlists.push({
      id: "made",
      name: body.Name,
      owned: true,
      entries: body.Ids.map((Id: string) => ({ Id })),
    });
    return [200, { Id: "made" }];
  });
  mock
    .onGet(/\.com\/Items/)
    .reply(() => [
      200,
      { Items: playlists.map(({ id, name }) => ({ Id: id, Name: name })) },
    ]);
  return { api, playlists };
};

const MOVIE: BaseItemDto = { Id: "movie-1", Type: "Movie" };
const SHOW: BaseItemDto = { Id: "show-1", Type: "Series" };

const setup = async (
  playlists: Playlist[],
  item: BaseItemDto = MOVIE,
  episode?: BaseItemDto,
) => {
  const server = makeServer(playlists);
  const store = createStore();
  store.set(apiAtom, server.api as never);
  store.set(userAtom, { Id: "user-1" } as never);
  const { result } = await renderHook(
    () => useJellyfinWatchlist(item, { episode }),
    {
      wrapper: ({ children }) => (
        <QueryWrapper>
          <JotaiProvider store={store}>{children}</JotaiProvider>
        </QueryWrapper>
      ),
    },
  );
  await waitFor(() => expect(result.current.isReady).toBe(true));
  return { ...server, result };
};

const press = async (result: { current: { toggle: () => void } }) =>
  act(async () => result.current.toggle());

const watchlist = (entries: Playlist["entries"], owned = true): Playlist => ({
  id: "list-1",
  name: "Watchlist",
  owned,
  entries,
});

test("the first title makes the playlist, for the user alone", async () => {
  const { api, playlists, result } = await setup([]);
  expect(result.current.isSaved).toBe(false);

  await press(result);

  await waitFor(() => expect(result.current.isSaved).toBe(true));
  expect(playlists).toHaveLength(1);
  expect(JSON.parse(api.mock.history.post[0].data)).toMatchObject({
    Name: "Watchlist",
    Ids: ["movie-1"],
    UserId: "user-1",
    IsPublic: false,
  });
});

test("a title on it comes off, and goes back on", async () => {
  const { playlists, result } = await setup([
    watchlist([{ Id: "movie-0" }, { Id: "movie-1" }]),
  ]);
  expect(result.current.isSaved).toBe(true);

  await press(result);
  await waitFor(() =>
    expect(playlists[0].entries.map(({ Id }) => Id)).toEqual(["movie-0"]),
  );
  await waitFor(() => expect(result.current.isSaved).toBe(false));

  await press(result);
  await waitFor(() =>
    expect(playlists[0].entries.map(({ Id }) => Id)).toEqual([
      "movie-0",
      "movie-1",
    ]),
  );
});

// Jellyfin takes a show apart and would add all of its episodes.
test("a show is saved as the episode that is next", async () => {
  const { playlists, result } = await setup([watchlist([])], SHOW, {
    Id: "episode-5",
    Type: "Episode",
    SeriesId: "show-1",
  });

  await press(result);

  await waitFor(() =>
    expect(playlists[0].entries.map(({ Id }) => Id)).toEqual(["episode-5"]),
  );
});

test("a show is on it through any of its episodes, which all come off", async () => {
  const { playlists, result } = await setup(
    [
      watchlist([
        { Id: "episode-1", SeriesId: "show-1" },
        { Id: "movie-0" },
        { Id: "episode-2", SeriesId: "show-1" },
      ]),
    ],
    SHOW,
    { Id: "episode-5", Type: "Episode", SeriesId: "show-1" },
  );
  expect(result.current.isSaved).toBe(true);

  await press(result);

  await waitFor(() =>
    expect(playlists[0].entries.map(({ Id }) => Id)).toEqual(["movie-0"]),
  );
});

// An administrator sees everyone's public playlists, and may edit them.
test("someone else's Watchlist is left alone", async () => {
  const { playlists, result } = await setup([
    watchlist([{ Id: "movie-1" }], false),
  ]);
  expect(result.current.isSaved).toBe(false);

  await press(result);

  await waitFor(() => expect(playlists).toHaveLength(2));
  expect(playlists[0].entries).toHaveLength(1);
});

test("a change the server refuses is said, and undone", async () => {
  const { api, result } = await setup([watchlist([])]);
  api.mock.onPost(/\/Playlists\/[^/]+\/Items(\?|$)/).reply(500);

  await press(result);

  await waitFor(() =>
    expect(toast.error).toHaveBeenCalledWith("item_card.watchlist_failed"),
  );
  await waitFor(() => expect(result.current.isSaved).toBe(false));
});
