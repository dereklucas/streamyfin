import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { QueryWrapper } from "@/test-utils/queryWrapper";
import { stubReactNative } from "@/test-utils/reactNative";
import type { TVOptionItem } from "@/utils/atoms/tvOptionModal";
import { TVTitleMenu } from "./TVTitleMenu";

// What a hook that pushes a sheet does right before it.
const mockPushSheet = () =>
  jest.requireActual("@/utils/tvModalOpener").armPressedOpener();

type Action = TVOptionItem<() => void>;
let mockSheet: { options: Action[]; onSelect: (run: () => void) => void };
jest.mock("@/hooks/useTVOptionModal", () => ({
  useTVOptionModal: () => ({
    showOptions: (sheet: typeof mockSheet) => {
      mockSheet = sheet;
      mockPushSheet();
    },
  }),
}));
let mockScreenFocus: (() => void) | undefined;
jest.mock("expo-router", () => ({
  useFocusEffect: (callback: () => void) => {
    mockScreenFocus = callback;
  },
}));
jest.mock("@/components/common/HeaderIcon", () => ({ HeaderIcon: () => null }));
jest.mock("@/components/tv/hooks/useTVFocusAnimation", () => ({
  useTVFocusAnimation: () => ({ focused: false, animatedStyle: {} }),
}));
const mockToggleFavorite = jest.fn();
jest.mock("@/hooks/useFavorite", () => ({
  useFavorite: () => ({
    isFavorite: false,
    toggleFavorite: mockToggleFavorite,
  }),
}));
const mockTogglePlayed = jest.fn();
jest.mock("@/hooks/useMarkAsPlayed", () => ({
  useMarkAsPlayed: () => mockTogglePlayed,
}));
const mockStartShuffle = jest.fn();
jest.mock("@/hooks/useShuffleQueue", () => ({
  useShuffleQueue: () => ({ startShuffle: mockStartShuffle }),
}));
const mockOpenSyncPlay = jest.fn((..._args: unknown[]) => mockPushSheet());
jest.mock("@/hooks/useSyncPlaySheet", () => ({
  useSyncPlaySheet: () => mockOpenSyncPlay,
}));
jest.mock("@/providers/SyncPlayProvider", () => ({
  useSyncPlay: () => ({ available: true }),
}));
let mockRequestMore: (() => void) | undefined;
jest.mock("@/hooks/useSeerrSeriesRequest", () => ({
  useSeerrSeriesRequest: () => mockRequestMore,
}));
let mockIsOffline = false;
jest.mock("@/providers/OfflineModeProvider", () => ({
  useOfflineMode: () => mockIsOffline,
}));
jest.mock(
  "@/constants/TVTypography",
  () => jest.requireActual("@/test-utils/stubModules").emptyTVTypographyModule,
);

const MOVIE: BaseItemDto = { Id: "movie-1", Name: "The Movie", Type: "Movie" };
const SHOW: BaseItemDto = { Id: "show-1", Name: "A Show", Type: "Series" };
const EPISODES: BaseItemDto[] = ["e1", "e2", "e3"].map((Id) => ({
  Id,
  Type: "Episode",
}));
const SEASON = { name: "Season 1", episodes: EPISODES.slice(0, 2) };

const button = () =>
  screen.getByRole("button", { name: "item_card.more_options" });
const open = async (menu: React.ReactElement) => {
  await render(menu, { wrapper: QueryWrapper });
  await fireEvent.press(button());
};
const labels = () =>
  mockSheet.options.map(({ label, sublabel }) =>
    sublabel ? `${label} (${sublabel})` : label,
  );
const choose = (label: string) =>
  act(async () => {
    const option = mockSheet.options[labels().indexOf(label)];
    mockSheet.onSelect(option.value);
  });

beforeEach(() => {
  mockRequestMore = undefined;
  mockIsOffline = false;
});
afterEach(() => jest.useRealTimers());

test("a film: watched, favorite, group watch and refresh", async () => {
  await open(<TVTitleMenu item={MOVIE} />);
  expect(labels()).toEqual([
    "common.mark_as_played",
    "music.track_options.add_to_favorites",
    "syncplay.title",
    "item_card.refresh",
  ]);
  await choose("common.mark_as_played");
  expect(mockTogglePlayed).toHaveBeenCalledWith(true);
  await choose("syncplay.title");
  expect(mockOpenSyncPlay).toHaveBeenCalledWith({
    ids: ["movie-1"],
    title: "The Movie",
  });
});

test("no watched mark while the picked version's own is on its way", async () => {
  await open(<TVTitleMenu item={MOVIE} isPlayedPending />);
  expect(labels()).not.toContain("common.mark_as_played");
});

test("a show shuffles the season on screen or all of it", async () => {
  mockRequestMore = jest.fn();
  await open(<TVTitleMenu item={SHOW} episodes={EPISODES} season={SEASON} />);
  await choose("player.shuffle (Season 1)");
  expect(mockStartShuffle).toHaveBeenLastCalledWith(SEASON.episodes, {
    isOffline: false,
  });
  await choose("player.shuffle (player.entire_series)");
  expect(mockStartShuffle).toHaveBeenLastCalledWith(EPISODES, {
    isOffline: false,
  });
  await choose("seerr.request_more");
  expect(mockRequestMore).toHaveBeenCalledTimes(1);
});

test("a show of one season shuffles without a choice, and offline does only that", async () => {
  mockIsOffline = true;
  await open(
    <TVTitleMenu
      item={SHOW}
      episodes={EPISODES}
      season={{ name: "Season 1", episodes: EPISODES }}
    />,
  );
  expect(labels()).toEqual(["player.shuffle"]);
});

test("takes the focus back after the sheet, and after a sheet opened from it", async () => {
  stubReactNative({ OS: "android", isTV: true });
  jest.useFakeTimers();
  await open(<TVTitleMenu item={MOVIE} />);
  await choose("syncplay.title");
  expect(button().props.hasTVPreferredFocus).toBe(false);
  await act(async () => {
    mockScreenFocus?.();
    jest.advanceTimersByTime(1000);
  });
  expect(button().props.hasTVPreferredFocus).toBe(true);
});

test("asks for the page's first focus only when handed it", async () => {
  const view = await render(<TVTitleMenu item={MOVIE} />, {
    wrapper: QueryWrapper,
  });
  expect(button().props.hasTVPreferredFocus).toBe(false);
  await view.rerender(<TVTitleMenu item={MOVIE} takesFocus />);
  expect(button().props.hasTVPreferredFocus).toBe(true);
});
