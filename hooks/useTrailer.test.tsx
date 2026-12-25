import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { renderHook } from "@testing-library/react-native";
import { Alert, Linking } from "react-native";
import { stubReactNative } from "@/test-utils/reactNative";
import { useTrailer } from "./useTrailer";

const mockGetLocalTrailers = jest.fn();
jest.mock("@jellyfin/sdk/lib/utils/api", () => ({
  getLibraryApi: () => ({ getLocalTrailers: mockGetLocalTrailers }),
}));
jest.mock("@/providers/JellyfinProvider", () =>
  jest
    .requireActual("@/test-utils/jellyfinProvider")
    .makeJellyfinAtomsModule({ basePath: "http://server" }, { Id: "user-1" }),
);
const mockPlayItem = jest.fn(async () => {});
jest.mock("@/hooks/usePlayItem", () => ({ usePlayItem: () => mockPlayItem }));

const LINK = "https://www.youtube.com/watch?v=trailer";
const setup = async (item: Partial<BaseItemDto>) =>
  (await renderHook(() => useTrailer({ Id: "movie-1", ...item }))).result
    .current;

beforeEach(() => {
  jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

test("a title without a trailer offers none", async () => {
  expect(await setup({})).toBeUndefined();
  expect(
    await setup({ RemoteTrailers: [{ Name: "No link" }] }),
  ).toBeUndefined();
});

test("the library's own trailer plays in the app, from its start", async () => {
  mockGetLocalTrailers.mockResolvedValue({ data: [{ Id: "trailer-1" }] });
  await (
    await setup({ LocalTrailerCount: 1, RemoteTrailers: [{ Url: LINK }] })
  )?.();

  expect(mockPlayItem).toHaveBeenCalledWith(
    { Id: "trailer-1" },
    { fromStart: true },
  );
  expect(Linking.openURL).not.toHaveBeenCalled();
});

test("the link opens when the library has none, or does not answer", async () => {
  await (await setup({ RemoteTrailers: [{ Url: LINK }] }))?.();
  expect(Linking.openURL).toHaveBeenCalledWith(LINK);

  mockGetLocalTrailers.mockRejectedValue(new Error("503"));
  await (
    await setup({ LocalTrailerCount: 1, RemoteTrailers: [{ Url: LINK }] })
  )?.();
  expect(Linking.openURL).toHaveBeenCalledTimes(2);
});

test("a trailer that cannot be opened says so", async () => {
  mockGetLocalTrailers.mockResolvedValue({ data: [] });
  await (await setup({ LocalTrailerCount: 1 }))?.();
  expect(Alert.alert).toHaveBeenCalledWith("common.no_trailer_available");
});

// It has no browser: the plain link opens nothing.
test("an Apple TV opens a YouTube link in YouTube's app", async () => {
  stubReactNative({ OS: "ios", isTV: true });
  await (await setup({ RemoteTrailers: [{ Url: LINK }] }))?.();
  expect(Linking.openURL).toHaveBeenCalledWith(
    "youtube://www.youtube.com/watch?v=trailer",
  );
});
