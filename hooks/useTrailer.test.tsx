import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { act, renderHook } from "@testing-library/react-native";
import { createStore, Provider as JotaiProvider } from "jotai";
import type React from "react";
import { Alert, Linking } from "react-native";
import { userAtom } from "@/providers/JellyfinProvider";
import { stubReactNative } from "@/test-utils/reactNative";
import { useTrailer } from "./useTrailer";

const mockGetLocalTrailers = jest.fn();
jest.mock("@jellyfin/sdk/lib/utils/api", () => ({
  getLibraryApi: () => ({ getLocalTrailers: mockGetLocalTrailers }),
}));
jest.mock("@/providers/JellyfinProvider", () => {
  const { atom } = jest.requireActual("jotai");
  return {
    apiAtom: atom({ basePath: "http://server" }),
    userAtom: atom(null),
  };
});
// Opening the player is the boundary; what matters is what it is asked for.
const mockPlayItem = jest.fn(async () => {});
jest.mock("@/hooks/usePlayItem", () => ({
  usePlayItem: () => mockPlayItem,
}));

const YOUTUBE = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
const LOCAL = { Id: "trailer-1", Type: "Trailer" } as BaseItemDto;

const movie = (extra: Partial<BaseItemDto> = {}): BaseItemDto => ({
  Id: "m1",
  Type: "Movie",
  RemoteTrailers: [{ Url: YOUTUBE }],
  LocalTrailerCount: 0,
  ...extra,
});

const setup = async (item: BaseItemDto) => {
  const store = createStore();
  store.set(userAtom, { Id: "user" } as never);
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <JotaiProvider store={store}>{children}</JotaiProvider>
  );
  const { result } = await renderHook(() => useTrailer(item), { wrapper });
  return result.current;
};

let openURL: jest.SpyInstance;
let alert: jest.SpyInstance;

beforeEach(() => {
  stubReactNative({ OS: "ios", isTV: false });
  openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
  alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  mockGetLocalTrailers.mockResolvedValue({ data: [LOCAL] });
});

describe("useTrailer", () => {
  test("plays the trailer stored with the movie, from the start", async () => {
    const trailer = await setup(movie({ LocalTrailerCount: 1 }));

    expect(trailer.hasTrailer).toBe(true);
    await act(() => trailer.playTrailer());

    expect(mockGetLocalTrailers).toHaveBeenCalledWith({
      itemId: "m1",
      userId: "user",
    });
    expect(mockPlayItem).toHaveBeenCalledWith(LOCAL, { fromStart: true });
    expect(openURL).not.toHaveBeenCalled();
  });

  test("opens YouTube on a phone when there is no stored trailer", async () => {
    const trailer = await setup(movie());

    await act(() => trailer.playTrailer());

    expect(mockGetLocalTrailers).not.toHaveBeenCalled();
    expect(openURL).toHaveBeenCalledWith(YOUTUBE);
  });

  // The server may have lost the file since the item was loaded.
  test("falls back to YouTube when the stored trailer cannot be had", async () => {
    mockGetLocalTrailers.mockRejectedValue(new Error("gone"));
    const trailer = await setup(movie({ LocalTrailerCount: 1 }));

    await act(() => trailer.playTrailer());

    expect(mockPlayItem).not.toHaveBeenCalled();
    expect(openURL).toHaveBeenCalledWith(YOUTUBE);
  });

  test("asks the YouTube app for the video on Apple TV", async () => {
    stubReactNative({ OS: "ios", isTV: true });
    const trailer = await setup(movie());

    await act(() => trailer.playTrailer());

    expect(openURL).toHaveBeenCalledWith("youtube://watch/dQw4w9WgXcQ");
  });

  test("tries the link after the YouTube app on Android TV", async () => {
    stubReactNative({ OS: "android", isTV: true });
    openURL.mockRejectedValueOnce(new Error("no app"));
    const trailer = await setup(movie());

    await act(() => trailer.playTrailer());

    expect(openURL).toHaveBeenNthCalledWith(1, "vnd.youtube:dQw4w9WgXcQ");
    expect(openURL).toHaveBeenNthCalledWith(2, YOUTUBE);
    expect(alert).not.toHaveBeenCalled();
  });

  test("says YouTube is needed when nothing opens the video", async () => {
    stubReactNative({ OS: "ios", isTV: true });
    openURL.mockRejectedValue(new Error("no app"));
    const trailer = await setup(movie());

    await act(() => trailer.playTrailer());

    expect(alert).toHaveBeenCalledWith(
      "common.trailer_needs_youtube_title",
      "common.trailer_needs_youtube_message",
    );
  });

  test("has no trailer when there is neither kind", async () => {
    const trailer = await setup(movie({ RemoteTrailers: [] }));

    expect(trailer.hasTrailer).toBe(false);
  });
});
