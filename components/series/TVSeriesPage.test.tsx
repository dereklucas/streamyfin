import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { createStore, Provider as JotaiProvider } from "jotai";
import { Alert } from "react-native";
import { apiAtom, userAtom } from "@/providers/JellyfinProvider";
import { makeApi } from "@/test-utils/jellyfinApi";
import { QueryWrapper } from "@/test-utils/queryWrapper";
import { settingsAtom } from "@/utils/atoms/settings";
import { tvSeriesSeasonModalAtom } from "@/utils/atoms/tvSeriesSeasonModal";
import { TVSeriesPage } from "./TVSeriesPage";

const mockShowSeasonModal = jest.fn();
jest.mock("@/hooks/useTVSeriesSeasonModal", () => ({
  useTVSeriesSeasonModal: () => ({ showSeasonModal: mockShowSeasonModal }),
}));
// The posters' menus can play, which opens the native player.
jest.mock("@/hooks/usePlayMedia", () => ({ usePlayMedia: () => jest.fn() }));
const mockPlayItem = jest.fn();
jest.mock("@/hooks/usePlayItem", () => ({ usePlayItem: () => mockPlayItem }));
// The trailer, the watchlist and the menu have specs of their own.
jest.mock("@/components/title/TVTitleActions", () => ({
  TVTitleActions: ({ children }: React.PropsWithChildren) => children,
}));
jest.mock("@/components/title/TVTitleHeader", () => ({
  TVTitleHeader: () => null,
}));
jest.mock("@/components/common/HeaderIcon", () => ({ HeaderIcon: () => null }));

jest.mock("expo-router", () => ({
  useSegments: () => ["(auth)", "(tabs)", "(home)"],
  useFocusEffect: () => {},
}));
jest.mock(
  "@/hooks/useAppRouter",
  () => jest.requireActual("@/test-utils/stubModules").appRouterModule,
);
jest.mock("@/providers/JellyfinProvider", () =>
  jest.requireActual("@/test-utils/jellyfinProvider").makeJellyfinAtomsModule(),
);
jest.mock("@/providers/OfflineModeProvider", () => ({
  useOfflineMode: () => false,
}));
jest.mock(
  "@/providers/NetworkStatusProvider",
  () => jest.requireActual("@/test-utils/appProviders").networkStatusModule,
);
jest.mock("@/providers/DownloadProvider", () => ({
  useDownload: () => ({
    refreshKey: 0,
    getDownloadedItems: () => [],
  }),
}));
jest.mock(
  "@/constants/TVTypography",
  () => jest.requireActual("@/test-utils/stubModules").emptyTVTypographyModule,
);
jest.mock("@/hooks/useTVThemeMusic", () => ({ useTVThemeMusic: () => {} }));

// The TV button's focus animation reaches the inactivity chain; the press
// and the disabled prop are what is under test.
jest.mock("@/components/tv/hooks/useTVFocusAnimation", () => ({
  useTVFocusAnimation: () => ({
    focused: false,
    handleFocus: () => {},
    handleBlur: () => {},
    animatedStyle: {},
  }),
}));
jest.mock("@/components/series/TVEpisodeList", () => ({
  TVEpisodeList: () => null,
}));
jest.mock("@/components/TVSimilarItems", () => ({
  TVSimilarItems: () => null,
}));
jest.mock("@/components/tv/TVCastCrewText", () => ({
  TVCastCrewText: () => null,
}));
jest.mock("@/components/common/ItemImage", () => ({ ItemImage: () => null }));
// SeasonPicker is imported for its seasonIndexAtom only; its syncplay button
// reaches the native player module.
jest.mock("@/components/syncplay/SyncPlayQueueButton", () => ({
  SyncPlayQueueButton: () => null,
}));
jest.mock(
  "react-native-reanimated",
  () => jest.requireActual("@/test-utils/reanimated").reanimatedModule,
);

// react-test-renderer has no native view behind TVFocusGuideView.
const RN = jest.requireActual("react-native");
Object.defineProperty(RN, "TVFocusGuideView", {
  value: RN.View,
  configurable: true,
});

const SERIES = {
  Id: "series-1",
  Type: "Series",
  Name: "Show",
} as never;

const SEASONS = [1, 2].map((n) => ({
  Id: `season-${n}`,
  Name: `Season ${n}`,
  Type: "Season",
  IndexNumber: n,
})) as BaseItemDto[];
const EPISODES = [1, 2].map((n) => ({
  Id: `episode-${n}`,
  Type: "Episode",
  ParentIndexNumber: n,
  IndexNumber: 1,
})) as BaseItemDto[];

const renderPage = async (nextEpisode?: BaseItemDto, store = createStore()) =>
  render(
    <QueryWrapper>
      <JotaiProvider store={store}>
        <TVSeriesPage
          item={SERIES}
          allEpisodes={EPISODES}
          nextEpisode={nextEpisode}
        />
      </JotaiProvider>
    </QueryWrapper>,
  );
const withSeasons = () => {
  const store = createStore();
  store.set(apiAtom, makeApi({ Items: SEASONS }));
  store.set(userAtom, { Id: "user-1" });
  return store;
};
const started = (position: number): BaseItemDto => ({
  ...EPISODES[1],
  RunTimeTicks: 12_000_000_000,
  UserData: { Key: "e", PlaybackPositionTicks: position },
});
const press = async (label: string) =>
  fireEvent.press(await screen.findByText(label));

beforeEach(() => mockPlayItem.mockClear());
afterEach(() => jest.restoreAllMocks());

describe("TVSeriesPage Play", () => {
  test("starts the next episode from the page itself", async () => {
    await renderPage(started(0));
    await press("item_card.play_label.play_episode");
    expect(mockPlayItem).toHaveBeenCalledWith(
      expect.objectContaining({ Id: "episode-2" }),
      { fromStart: true, isOffline: false },
    );
  });

  test("goes on where the episode was left, once asked", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const store = createStore();
    store.set(settingsAtom, { showResumeDialog: true });
    await renderPage(started(6_000_000_000), store);
    await press("item_card.play_label.resume_episode_left");
    expect(mockPlayItem).not.toHaveBeenCalled();

    alert.mock.calls[0][2]?.find((button) => button.isPreferred)?.onPress?.();
    expect(mockPlayItem).toHaveBeenCalledWith(expect.anything(), {
      fromStart: false,
      isOffline: false,
    });
  });

  test("goes on without asking when the question is off", async () => {
    const store = createStore();
    store.set(settingsAtom, { showResumeDialog: false });
    await renderPage(started(6_000_000_000), store);
    await press("item_card.play_label.resume_episode_left");
    expect(mockPlayItem).toHaveBeenCalledWith(expect.anything(), {
      fromStart: false,
      isOffline: false,
    });
  });

  // It holds the page's first focus, so it is there before its episode is.
  test("is there, and does nothing, until the episode is known", async () => {
    await renderPage();
    const play = await screen.findByRole("button", { name: "common.play" });
    expect(play.props.hasTVPreferredFocus).toBe(true);
    await fireEvent.press(play);
    expect(mockPlayItem).not.toHaveBeenCalled();
  });

  // A sheet sits on top: a press must not reach what is under it.
  test("is disabled while the season sheet is open", async () => {
    const store = createStore();
    store.set(tvSeriesSeasonModalAtom, {
      seasons: [],
      selectedSeasonIndex: 1,
      itemId: "series-1",
      onSeasonSelect: () => {},
    });
    await renderPage(started(0), store);
    await press("item_card.play_label.play_episode");
    expect(mockPlayItem).not.toHaveBeenCalled();
  });
});

test("the season over the episodes opens the choice of seasons", async () => {
  const store = withSeasons();
  await renderPage(undefined, store);
  await fireEvent.press(
    await screen.findByRole("button", { name: "Season 1" }),
  );
  expect(mockShowSeasonModal).toHaveBeenCalledWith(
    expect.objectContaining({ selectedSeasonIndex: 1, itemId: "series-1" }),
  );
});
