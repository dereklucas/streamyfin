import { detailHeaderHeight, isTabletWindow } from "./tabletLayout";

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
