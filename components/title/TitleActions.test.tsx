import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet, Text } from "react-native";
import { TitleActions } from "./TitleActions";
import { TitleStyle } from "./TitleStyle";

let mockWindow = { width: 402, height: 874, scale: 3, fontScale: 1 };
jest.mock("react-native/Libraries/Utilities/useWindowDimensions", () => ({
  __esModule: true,
  default: () => mockWindow,
}));
let mockOffline = false;
jest.mock("@/providers/OfflineModeProvider", () => ({
  useOfflineMode: () => mockOffline,
}));
let mockTrailer: jest.Mock | undefined;
jest.mock("@/hooks/useTrailer", () => ({ useTrailer: () => mockTrailer }));
const mockToggle = jest.fn();
let mockWatchlist = { isSaved: false, isReady: true, toggle: mockToggle };
jest.mock("@/hooks/useJellyfinWatchlist", () => ({
  useJellyfinWatchlist: () => mockWatchlist,
}));
// It asks Wikidata for the awards, and has a spec of its own.
jest.mock("@/components/Ratings", () => ({ Ratings: () => null }));
jest.mock("@/components/common/HeaderIcon", () => ({ HeaderIcon: () => null }));

const MOVIE: BaseItemDto = {
  Id: "movie-1",
  Type: "Movie",
  ProductionYear: 2024,
  RunTimeTicks: 100,
  Overview: "What it is about",
  UserData: { Key: "x", PlaybackPositionTicks: 25 },
};
const renderActions = (item = MOVIE, playing: BaseItemDto | undefined = item) =>
  render(
    <TitleStyle accent='#123456'>
      <TitleActions item={item} playing={playing}>
        <Text>play button</Text>
      </TitleActions>
    </TitleStyle>,
  );

beforeEach(() => {
  mockWindow = { width: 402, height: 874, scale: 3, fontScale: 1 };
  mockOffline = false;
  mockTrailer = jest.fn(async () => {});
  mockWatchlist = { isSaved: false, isReady: true, toggle: mockToggle };
});

test("the trailer and the watchlist stand under Play", async () => {
  await renderActions();
  expect(screen.getByText("play button")).toBeTruthy();
  expect(screen.getByText("What it is about")).toBeTruthy();

  await fireEvent.press(screen.getByText("item_card.trailer"));
  expect(mockTrailer).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByLabelText("watchlists.add_to_watchlist"));
  expect(mockToggle).toHaveBeenCalledTimes(1);
});

test("a saved title offers to come off the watchlist", async () => {
  mockWatchlist.isSaved = true;
  await renderActions();
  expect(
    screen.getByLabelText("watchlists.remove_from_watchlist"),
  ).toBeTruthy();
});

test("offline has neither, and a title without a trailer no button for it", async () => {
  mockTrailer = undefined;
  const view = await renderActions();
  expect(screen.queryByText("item_card.trailer")).toBeNull();
  expect(screen.getByText("item_card.watchlist")).toBeTruthy();
  await view.unmount();

  mockOffline = true;
  await renderActions();
  expect(screen.queryByText("item_card.watchlist")).toBeNull();
});

test("the line under Play is as far as the title was watched, in its colour", async () => {
  await renderActions();
  const line = screen.getByTestId("title-progress");
  const fill = line.children[0] as unknown as { props: { style: object } };
  expect(StyleSheet.flatten(fill.props.style)).toMatchObject({
    width: "25%",
    backgroundColor: "#123456",
  });
});

test("nothing watched draws no line", async () => {
  await renderActions({ ...MOVIE, UserData: undefined });
  expect(screen.queryByTestId("title-progress")).toBeNull();
});

test("what cannot be played says so instead of offering Play", async () => {
  await renderActions({ ...MOVIE, Type: "Book" });
  expect(screen.queryByText("play button")).toBeNull();
});
