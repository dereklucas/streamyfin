import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { TVTitleActions } from "./TVTitleActions";

jest.mock("@/components/title/TVTitleMenu", () => ({
  TVTitleMenu: () => null,
}));
jest.mock("@/components/common/HeaderIcon", () => ({ HeaderIcon: () => null }));
jest.mock("@/components/tv/hooks/useTVFocusAnimation", () => ({
  useTVFocusAnimation: () => ({ focused: false, animatedStyle: {} }),
}));
jest.mock("@/components/tv/TVProgressBar", () => ({
  TVProgressBar: ({ progress }: { progress: number }) => {
    const { Text } = jest.requireActual("react-native");
    return <Text>{`watched ${progress}`}</Text>;
  },
}));
jest.mock(
  "@/constants/TVTypography",
  () => jest.requireActual("@/test-utils/stubModules").emptyTVTypographyModule,
);
let mockIsOffline = false;
jest.mock("@/providers/OfflineModeProvider", () => ({
  useOfflineMode: () => mockIsOffline,
}));
let mockTrailer: jest.Mock | undefined;
jest.mock("@/hooks/useTrailer", () => ({ useTrailer: () => mockTrailer }));
const mockToggle = jest.fn();
let mockWatchlist = { isSaved: false, isReady: true };
jest.mock("@/hooks/useJellyfinWatchlist", () => ({
  useJellyfinWatchlist: () => ({ ...mockWatchlist, toggle: mockToggle }),
}));

const MOVIE: BaseItemDto = { Id: "movie-1", Type: "Movie", RunTimeTicks: 100 };
const watchlist = () => screen.getByText("item_card.watchlist");

beforeEach(() => {
  mockIsOffline = false;
  mockTrailer = jest.fn();
  mockWatchlist = { isSaved: false, isReady: true };
  mockToggle.mockClear();
});

test("the trailer and the watchlist are a press away", async () => {
  await render(<TVTitleActions item={MOVIE} playing={MOVIE} />);
  await fireEvent.press(screen.getByText("item_card.trailer"));
  expect(mockTrailer).toHaveBeenCalledTimes(1);
  await fireEvent.press(watchlist());
  expect(mockToggle).toHaveBeenCalledTimes(1);
  expect(screen.queryByText(/watched/)).toBeNull();
});

// Disabling it would hand its focus to a neighbour.
test("the watchlist drops a press until the list is known, and stays focusable", async () => {
  mockWatchlist.isReady = false;
  await render(<TVTitleActions item={MOVIE} />);
  await fireEvent.press(watchlist());
  expect(mockToggle).not.toHaveBeenCalled();
  expect(
    screen.getByRole("button", { name: "watchlists.add_to_watchlist" }).props
      .focusable,
  ).not.toBe(false);
});

test("the line shows how far what Play plays was watched", async () => {
  const playing = {
    ...MOVIE,
    UserData: { Key: "x", PlaybackPositionTicks: 25 },
  };
  await render(<TVTitleActions item={MOVIE} playing={playing} />);
  expect(screen.getByText("watched 0.25")).toBeTruthy();
});

test("without a trailer, or offline, there is no button that cannot work", async () => {
  mockTrailer = undefined;
  const view = await render(<TVTitleActions item={MOVIE} />);
  expect(screen.queryByText("item_card.trailer")).toBeNull();

  mockIsOffline = true;
  await view.rerender(<TVTitleActions item={{ ...MOVIE }} />);
  expect(screen.queryByText("item_card.watchlist")).toBeNull();
});
