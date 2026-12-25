import { act, fireEvent, render, screen } from "@testing-library/react-native";
import * as SplashScreen from "expo-splash-screen";
import { Provider as JotaiProvider } from "jotai";
import { AppState } from "react-native";
import { LAUNCH_COUNT_KEY, LAUNCH_FADE_MS } from "@/constants/Launch";
import { stubReactNative } from "@/test-utils/reactNative";
import { launchReadyAtom } from "@/utils/atoms/launch";
import { storage } from "@/utils/mmkv";
import { store } from "@/utils/store";

type Timing = { duration: number; done: (completed: boolean) => void };
const mockTimings: Timing[] = [];
let mockReducedMotion = false;
let mockUrl: string | null = null;

jest.mock("react-native-reanimated", () => ({
  ...jest.requireActual("@/test-utils/reanimated").reanimatedModule,
  ReduceMotion: { Never: "never" },
  useReducedMotion: () => mockReducedMotion,
  withTiming: (
    _to: number,
    { duration }: { duration: number },
    done: Timing["done"],
  ) => {
    mockTimings.push({ duration, done });
    return 0;
  },
}));
jest.mock("expo-splash-screen", () => ({
  hide: jest.fn(),
  hideAsync: jest.fn(),
}));
jest.mock("expo-linking", () => ({ getLinkingURL: () => mockUrl }));

const hidden = { includeHiddenElements: true };
const cover = () => screen.queryByTestId("launch-cover", hidden);
const finish = (index: number) => act(() => mockTimings[index].done(true));
const settle = () => act(() => store.set(launchReadyAtom, true));

/** A new process each time: the cover plays once in one. */
const launch = async () => {
  let LaunchCover: typeof import("@/components/launch/LaunchCover").LaunchCover;
  jest.isolateModules(() => {
    jest.doMock("react", () => mockReact);
    jest.doMock("react-native", () => mockReactNative);
    jest.doMock("jotai", () => mockJotai);
    jest.doMock("@/utils/atoms/launch", () => ({ launchReadyAtom }));
    jest.doMock("@/utils/mmkv", () => ({ storage }));
    jest.doMock("expo-splash-screen", () => SplashScreen);
    LaunchCover = require("@/components/launch/LaunchCover").LaunchCover;
  });
  const view = await render(
    <JotaiProvider store={store}>
      {/* @ts-expect-error assigned in isolateModules */}
      <LaunchCover />
    </JotaiProvider>,
  );
  return view;
};
const mockReact = require("react");
const mockReactNative = require("react-native");
const mockJotai = require("jotai");

const layOut = () =>
  act(() => {
    const view = cover();
    if (view) fireEvent(view, "layout", {});
  });

beforeEach(() => {
  mockTimings.length = 0;
  mockReducedMotion = false;
  mockUrl = null;
  storage.remove(LAUNCH_COUNT_KEY);
  store.set(launchReadyAtom, false);
  jest.clearAllMocks();
  stubReactNative({ OS: "ios", isTV: false });
  AppState.currentState = "active";
  jest
    .spyOn(globalThis, "requestAnimationFrame")
    .mockImplementation((callback) => {
      callback(0);
      return 0;
    });
});

it("takes over from the still, and opens once the app is ready and it has played", async () => {
  await launch();
  await layOut();
  expect(SplashScreen.hide).toHaveBeenCalled();
  expect(storage.getNumber(LAUNCH_COUNT_KEY)).toBe(1);

  await settle();
  expect(mockTimings).toHaveLength(1);
  expect(cover()?.props.pointerEvents).toBe("auto");

  await finish(0);
  expect(mockTimings).toHaveLength(2);
  expect(cover()?.props.pointerEvents).toBe("none");

  await finish(1);
  expect(cover()).toBeNull();
});

it("stays dressed until the app is ready", async () => {
  await launch();
  await layOut();
  await finish(0);
  expect(mockTimings).toHaveLength(1);
  await settle();
  expect(mockTimings).toHaveLength(2);
});

it("opens at once on a tap", async () => {
  await launch();
  await layOut();
  await settle();
  await act(() => fireEvent.press(screen.getByTestId("launch-skip", hidden)));
  expect(mockTimings).toHaveLength(2);
});

it("goes straight in when a link opened the app, and does not count it", async () => {
  mockUrl = "streamyfin://items/1";
  await launch();
  await layOut();
  await settle();
  expect(mockTimings).toHaveLength(1);
  expect(storage.getNumber(LAUNCH_COUNT_KEY)).toBeUndefined();
});

it("fades with Reduce Motion on", async () => {
  mockReducedMotion = true;
  await launch();
  await layOut();
  await settle();
  expect(mockTimings.map(({ duration }) => duration)).toEqual([LAUNCH_FADE_MS]);
});

it("waits for the app to come to the front when it started behind", async () => {
  AppState.currentState = "background";
  const listen = jest.spyOn(AppState, "addEventListener");
  await launch();
  await layOut();
  expect(mockTimings).toHaveLength(0);
  const [, change] = listen.mock.calls[0];
  await act(() => change("active"));
  expect(mockTimings).toHaveLength(1);
});

it("draws nothing on a TV", async () => {
  stubReactNative({ OS: "ios", isTV: true });
  await launch();
  expect(cover()).toBeNull();
});
