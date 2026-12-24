import { Platform } from "react-native";
import {
  detailHeaderHeight,
  heroCardSize,
  isTabletWindow,
  libraryTileColumns,
  readableSideInset,
} from "./tabletLayout";

const PHONE_PORTRAIT = { width: 402, height: 874 };
const PHONE_LANDSCAPE = { width: 874, height: 402 };
const IPAD_13 = { width: 1032, height: 1376 };
const IPAD_11 = { width: 834, height: 1210 };
const landscape = ({ width, height }: { width: number; height: number }) => ({
  width: height,
  height: width,
});

describe("isTabletWindow", () => {
  test.each([
    ["a phone", PHONE_PORTRAIT, false],
    ["a phone on its side, however wide", PHONE_LANDSCAPE, false],
    ["an iPad in portrait", IPAD_11, true],
    ["an iPad in landscape", landscape(IPAD_11), true],
    ["an app sharing an iPad's screen", { width: 375, height: 1032 }, false],
  ])("%s", (_name, window, expected) => {
    expect(isTabletWindow(window)).toBe(expected);
  });
});

test("a TV keeps its own layout, however large", () => {
  const isTV = jest.spyOn(Platform, "isTV", "get").mockReturnValue(true);
  expect(isTabletWindow({ width: 1920, height: 1080 })).toBe(false);
  isTV.mockRestore();
});

describe("detailHeaderHeight", () => {
  test("a phone keeps its own height, either way up", () => {
    expect(detailHeaderHeight(PHONE_PORTRAIT, 400)).toBe(400);
    expect(detailHeaderHeight(PHONE_LANDSCAPE, 230)).toBe(230);
  });

  test("an iPad in portrait shows the backdrop whole", () => {
    expect(detailHeaderHeight(IPAD_13, 400)).toBe(581);
    expect(detailHeaderHeight(IPAD_11, 400)).toBe(469);
  });

  test("an iPad in landscape leaves room under it for the title and Play", () => {
    expect(detailHeaderHeight(landscape(IPAD_13), 230)).toBe(568);
    expect(detailHeaderHeight(landscape(IPAD_11), 230)).toBe(459);
  });
});

describe("heroCardSize", () => {
  const size = (window: { width: number; height: number }) =>
    heroCardSize(window, { width: window.width - 72, height: 380 });

  test("a phone keeps its own size, either way up", () => {
    expect(size(PHONE_PORTRAIT)).toEqual({ width: 330, height: 380 });
    expect(size(PHONE_LANDSCAPE)).toEqual({ width: 802, height: 380 });
  });

  test("a large iPad gets the whole backdrop, not the whole width", () => {
    expect(size(IPAD_13)).toEqual({ width: 800, height: 450 });
    expect(size(landscape(IPAD_13))).toEqual({ width: 800, height: 450 });
  });

  test("a small one leaves room under it in landscape", () => {
    expect(size(IPAD_11)).toEqual({ width: 762, height: 429 });
    expect(size(landscape(IPAD_11))).toEqual({ width: 667, height: 375 });
  });
});

describe("readableSideInset", () => {
  test("centres the column on an iPad", () => {
    expect(readableSideInset(landscape(IPAD_13), 720)).toBe(328);
    expect(readableSideInset(IPAD_11, 720)).toBe(57);
  });

  test("adds nothing on a phone or in a window narrower than the column", () => {
    expect(readableSideInset(PHONE_LANDSCAPE, 720)).toBe(0);
    expect(readableSideInset({ width: 678, height: 1032 }, 720)).toBe(0);
  });
});

test("libraryTileColumns", () => {
  expect(libraryTileColumns(landscape(IPAD_13).width)).toBe(4);
  expect(libraryTileColumns(landscape(IPAD_11).width)).toBe(4);
  expect(libraryTileColumns(IPAD_13.width)).toBe(3);
  expect(libraryTileColumns(IPAD_11.width)).toBe(2);
  expect(libraryTileColumns(620)).toBe(2);
});
