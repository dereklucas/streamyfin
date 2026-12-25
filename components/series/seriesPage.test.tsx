// Spec for app/(auth)/(tabs)/(home,libraries,search,more,tv-favorites,tv-watchlists)/series/[id].tsx.
// It lives here rather than next to the page because Expo Router turns every
// file under app/ into a route. Whether the page draws is under test: the
// sections it holds are stubbed, and useSeriesQueries has its own spec.
import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { render, screen } from "@testing-library/react-native";
import { JotaiQueryWrapper } from "@/test-utils/queryWrapper";

const mockItem: { current: BaseItemDto | null } = { current: null };

jest.mock("expo-router", () => ({
  useLocalSearchParams: () => ({ id: "series-1" }),
  useNavigation: () => ({ setOptions: () => {} }),
}));
jest.mock(
  "@/providers/JellyfinProvider",
  () =>
    jest.requireActual("@/test-utils/jellyfinProvider").jellyfinProviderModule,
);
jest.mock("@/components/series/useSeriesQueries", () => ({
  useSeriesQueries: () => ({
    item: mockItem.current,
    allEpisodes: [],
    isLoading: false,
  }),
}));
jest.mock("@/hooks/useLeaveWhenGone", () => ({ useLeaveWhenGone: () => {} }));
jest.mock("@/components/ParallaxPage", () => {
  const { View: MockView } = jest.requireActual("react-native");
  return {
    ParallaxScrollView: ({
      headerImage,
      logo,
      children,
    }: {
      headerImage: React.ReactNode;
      logo: React.ReactNode;
      children: React.ReactNode;
    }) => (
      <MockView>
        <MockView testID='header'>{headerImage}</MockView>
        {logo}
        {children}
      </MockView>
    ),
  };
});
// The parts of the page have specs of their own.
jest.mock("@/components/title/TitleActions", () => ({
  TitleActions: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("@/components/title/ShowPlayButton", () => ({
  ShowPlayButton: ({ episode }: { episode?: BaseItemDto }) => {
    const { Text: MockText } = jest.requireActual("react-native");
    return <MockText>{`plays ${episode?.Id}`}</MockText>;
  },
}));
jest.mock("@/components/title/TitleMenu", () => ({ TitleMenu: () => null }));
jest.mock("@/hooks/useSeriesPlaybackTarget", () => ({
  useSeriesPlaybackTarget: () => ({
    episode: { Id: "episode-5", ParentIndexNumber: 7 },
    isSettled: true,
  }),
}));
jest.mock("@/components/item/ItemCredits", () => ({ ItemCredits: () => null }));
jest.mock("@/components/item/ItemPeopleSections", () => ({
  ItemPeopleSections: () => null,
}));
jest.mock("@/components/series/SeasonPicker", () => ({
  SeasonPicker: (props: {
    initialSeasonIndex?: number;
    playingId?: string;
  }) => {
    const { Text: MockText } = jest.requireActual("react-native");
    return (
      <MockText>{`season ${props.initialSeasonIndex} at ${props.playingId}`}</MockText>
    );
  },
  seasonIndexAtom: jest.requireActual("jotai").atom({}),
}));
jest.mock("@/components/SimilarItems", () => ({ SimilarItems: () => null }));
jest.mock("@/components/series/TVSeriesPage", () => ({
  TVSeriesPage: () => null,
}));
jest.mock("@/components/DownloadItem", () => ({ DownloadItems: () => null }));
// A header button the page draws, never pressed here: its SyncPlay check loads the native player module.
jest.mock("@/components/cast/OutputButton", () => ({
  OutputButton: () => null,
}));

const renderPage = async (item: BaseItemDto) => {
  mockItem.current = item;
  const Page =
    require("@/app/(auth)/(tabs)/(home,libraries,search,more,tv-favorites,tv-watchlists)/series/[id]").default;
  await render(<Page />, { wrapper: JotaiQueryWrapper });
};

describe("series page", () => {
  // getItemImageUrl answers null for a series without artwork, where the old
  // helper built an untagged URL; the page hid itself, episodes included.
  test("shows a series that has no artwork", async () => {
    await renderPage({ Id: "series-1", Name: "A Show", Type: "Series" });

    expect(await screen.findByText("A Show")).toBeTruthy();
    expect(screen.getByTestId("header")).toBeTruthy();
  });

  test("draws a series' backdrop in the header", async () => {
    await renderPage({
      Id: "series-1",
      Name: "A Show",
      Type: "Series",
      BackdropImageTags: ["backdrop"],
    });

    await screen.findByText("A Show");
    expect(
      screen.getByTestId(/\/Items\/series-1\/Images\/Backdrop\?.*tag=backdrop/),
    ).toBeTruthy();
  });

  test("plays the next episode, and opens on its season", async () => {
    await renderPage({ Id: "series-1", Name: "A Show", Type: "Series" });

    expect(await screen.findByText("plays episode-5")).toBeTruthy();
    expect(screen.getByText("season 7 at episode-5")).toBeTruthy();
  });
});
