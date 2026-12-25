import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { act, render } from "@testing-library/react-native";
import { createStore, Provider as JotaiProvider } from "jotai";
import type { ActionOption } from "@/components/PlatformDropdown";
import { userAtom } from "@/providers/JellyfinProvider";
import { TitleMenu } from "./TitleMenu";

let mockOptions: ActionOption[] | null = null;
jest.mock("@/components/PlatformDropdown", () => ({
  PlatformDropdown: ({ groups }: { groups: { options: ActionOption[] }[] }) => {
    mockOptions = groups.flatMap((group) => group.options);
    return null;
  },
}));
jest.mock("@/components/PlayInRemoteSession", () => ({
  RemoteSessionModal: () => null,
}));
jest.mock("@/components/watchlists/WatchlistSheet", () => ({
  WatchlistSheet: () => null,
}));
jest.mock("@/components/common/HeaderIcon", () => ({ HeaderIcon: () => null }));
const mockToggleFavorite = jest.fn();
jest.mock("@/hooks/useFavorite", () => ({
  useFavorite: () => ({
    isFavorite: false,
    toggleFavorite: mockToggleFavorite,
  }),
}));
const mockTogglePlayed = jest.fn();
const mockMarkedItems = jest.fn();
jest.mock("@/hooks/useMarkAsPlayed", () => ({
  useMarkAsPlayed: (items: BaseItemDto[]) => {
    mockMarkedItems(items);
    return mockTogglePlayed;
  },
}));
const mockStartShuffle = jest.fn();
jest.mock("@/hooks/useShuffleQueue", () => ({
  useShuffleQueue: () => ({ startShuffle: mockStartShuffle }),
}));
const mockOpenSyncPlay = jest.fn();
jest.mock("@/hooks/useSyncPlaySheet", () => ({
  useSyncPlaySheet: () => mockOpenSyncPlay,
}));
jest.mock("@/providers/SyncPlayProvider", () => ({
  useSyncPlay: () => ({ available: true }),
}));
jest.mock("@/hooks/useWatchlists", () => ({
  useStreamystatsEnabled: () => false,
}));
jest.mock("@/utils/atoms/settings", () => ({
  useSettings: () => ({ settings: {} }),
}));
jest.mock("@/providers/JellyfinProvider", () => {
  const { atom } = jest.requireActual("jotai");
  return { userAtom: atom(null) };
});

const MOVIE: BaseItemDto = { Id: "movie-1", Name: "The Movie", Type: "Movie" };
const SHOW: BaseItemDto = { Id: "show-1", Name: "A Show", Type: "Series" };
const EPISODES: BaseItemDto[] = [
  { Id: "e1", Type: "Episode" },
  { Id: "e2", Type: "Episode" },
];
const labels = () => mockOptions?.map((option) => option.label);
const press = (label: string) =>
  act(async () =>
    mockOptions?.find((option) => option.label === label)?.onPress(),
  );

beforeEach(() => {
  mockOptions = null;
});

test("a film: watched, favorite and group watch", async () => {
  await render(<TitleMenu item={MOVIE} isOffline={false} />);
  expect(labels()).toEqual([
    "common.mark_as_played",
    "music.track_options.add_to_favorites",
    "syncplay.title",
  ]);

  await press("common.mark_as_played");
  expect(mockTogglePlayed).toHaveBeenCalledWith(true);
  await press("music.track_options.add_to_favorites");
  expect(mockToggleFavorite).toHaveBeenCalledTimes(1);
  await press("syncplay.title");
  expect(mockOpenSyncPlay).toHaveBeenCalledWith({
    ids: ["movie-1"],
    title: "The Movie",
  });
});

test("the watched mark goes on the version picked", async () => {
  const cut = {
    ...MOVIE,
    Id: "movie-1-cut",
    UserData: { Key: "x", Played: true },
  };
  await render(<TitleMenu item={MOVIE} playedItem={cut} isOffline={false} />);
  expect(mockMarkedItems).toHaveBeenLastCalledWith([cut]);
  expect(labels()).toContain("common.mark_as_not_played");
});

test("a show shuffles its episodes", async () => {
  await render(<TitleMenu item={SHOW} episodes={EPISODES} isOffline={false} />);
  await press("player.shuffle");
  expect(mockStartShuffle).toHaveBeenCalledWith(EPISODES, { isOffline: false });
});

test("offline a show only shuffles, and one episode leaves no menu", async () => {
  const view = await render(
    <TitleMenu item={SHOW} episodes={EPISODES} isOffline />,
  );
  expect(labels()).toEqual(["player.shuffle"]);

  mockOptions = null;
  await view.rerender(
    <TitleMenu item={SHOW} episodes={[EPISODES[0]]} isOffline />,
  );
  expect(mockOptions).toBeNull();
});

test("only an administrator can play on another device", async () => {
  const store = createStore();
  store.set(userAtom, { Policy: { IsAdministrator: true } } as never);
  await render(
    <JotaiProvider store={store}>
      <TitleMenu item={MOVIE} isOffline={false} />
    </JotaiProvider>,
  );
  expect(labels()).toContain("item_card.play_on_another_device");
});
