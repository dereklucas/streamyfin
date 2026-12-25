import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { renderHook, waitFor } from "@testing-library/react-native";
import { QueryWrapper } from "@/test-utils/queryWrapper";
import { useSeriesPlaybackTarget } from "./useSeriesPlaybackTarget";

const mockGetNextUp = jest.fn();
jest.mock("@jellyfin/sdk/lib/utils/api", () => ({
  getShowApi: () => ({ getNextUp: mockGetNextUp }),
}));
jest.mock("@/providers/JellyfinProvider", () =>
  jest
    .requireActual("@/test-utils/jellyfinProvider")
    .makeJellyfinAtomsModule({ basePath: "http://server" }, { Id: "user-1" }),
);

const EPISODES: BaseItemDto[] = [
  { Id: "s1e1", ParentIndexNumber: 1, IndexNumber: 1 },
  { Id: "s1e2", ParentIndexNumber: 1, IndexNumber: 2 },
];
const answer = (Items: BaseItemDto[]) =>
  mockGetNextUp.mockResolvedValue({ data: { Items } });

const setup = async (episodes: BaseItemDto[] | undefined, isOffline = false) =>
  (
    await renderHook(
      () => useSeriesPlaybackTarget("show-1", episodes, isOffline),
      { wrapper: QueryWrapper },
    )
  ).result;

// An episode skipped seasons ago is still unwatched: the first of those is not
// where the viewer is.
test("the server's next episode wins over the first unwatched one", async () => {
  answer([{ Id: "s7e5" }]);
  const result = await setup(EPISODES);

  expect(result.current).toEqual({ episode: undefined, isSettled: false });
  await waitFor(() => expect(result.current.episode?.Id).toBe("s7e5"));
});

test("a show the server has nothing next for starts at its first episode", async () => {
  answer([]);
  const result = await setup(EPISODES);
  await waitFor(() => expect(result.current.episode?.Id).toBe("s1e1"));
});

test("a missing episode is never the one to play", async () => {
  answer([{ Id: "gone", LocationType: "Virtual" }]);
  const result = await setup([
    { ...EPISODES[0], LocationType: "Virtual" },
    EPISODES[1],
  ]);
  await waitFor(() => expect(result.current.episode?.Id).toBe("s1e2"));
});

test("offline the downloads decide, and nothing is asked", async () => {
  mockGetNextUp.mockClear();
  const result = await setup(EPISODES, true);
  expect(result.current.episode?.Id).toBe("s1e1");
  expect(mockGetNextUp).not.toHaveBeenCalled();
});
