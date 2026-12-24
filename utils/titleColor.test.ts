import { BRAND_INK, BRAND_MARIGOLD, TITLE_COLOR } from "@/constants/TitleColor";
import {
  blurhashPixels,
  paletteColorForHue,
  rgbToOklch,
  titleColorFromBlurhashes,
  titleColorFromPixels,
} from "./titleColor";

// BlurHashes of real posters.
const DUNE = "mQD*2|}Aw|s:,;$hWCW=NuNwNaWW$*jYWXj[oJn%ayWXoffQWCfk";
const RINGS_OF_POWER = "mJAJ.z0M-PR.xvM|s+WFaya}jsj]t7WCs.RkofWBj@j[j[kCWBt7";
const BLACK_AND_WHITE = "mPEMLDWB9FayM{ayxuWB00of-;ay?bt7ayt7M{oft7t7ayayM{t7";

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => {
  const n = Number.parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex).map((v) =>
    v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};
const degrees = (hex: string) =>
  ((rgbToOklch(rgb(hex)).h * 180) / Math.PI + 360) % 360;
const fill = (color: Rgb, count: number) => Array<Rgb>(count).fill(color);

describe("paletteColorForHue", () => {
  const hues = Array.from({ length: 72 }, (_, i) => (i * 5 * Math.PI) / 180);

  test("keeps the label readable whatever the hue", () => {
    for (const hue of hues) {
      for (const chroma of [0.03, 0.3]) {
        expect(
          contrast(paletteColorForHue(hue, chroma), BRAND_INK),
        ).toBeGreaterThanOrEqual(TITLE_COLOR.minContrast - 0.05);
      }
    }
  });

  test("keeps every hue about as bright as marigold, and never dull", () => {
    for (const hue of hues) {
      const { l, c } = rgbToOklch(rgb(paletteColorForHue(hue, 0.03)));
      expect(l).toBeGreaterThan(TITLE_COLOR.minLightness - 0.01);
      expect(l).toBeLessThan(TITLE_COLOR.maxLightness + 0.01);
      // Cyan is the weakest hue a screen has at this lightness.
      expect(c).toBeGreaterThan(0.12);
    }
  });
});

describe("titleColorFromPixels", () => {
  test("lifts a dark, dull blue to a strong one of the same hue", () => {
    const color = titleColorFromPixels(fill([44, 55, 77], 100));
    expect(color).not.toBeNull();
    expect(Math.abs(degrees(color!) - degrees("#2c374d"))).toBeLessThan(6);
  });

  test("takes the vivid accent over a larger dull background", () => {
    const color = titleColorFromPixels([
      ...fill([120, 125, 140], 80),
      ...fill([210, 30, 30], 20),
    ]);
    expect(degrees(color!)).toBeGreaterThan(10);
    expect(degrees(color!)).toBeLessThan(45);
  });

  test("finds no colour in black and white artwork", () => {
    expect(
      titleColorFromPixels([
        ...fill([0, 0, 0], 50),
        ...fill([240, 240, 240], 50),
      ]),
    ).toBeNull();
    expect(titleColorFromPixels(fill([128, 128, 128], 100))).toBeNull();
  });

  test("finds no colour in no pixels", () => {
    expect(titleColorFromPixels([])).toBeNull();
  });
});

describe("blurhashPixels", () => {
  test("reads the average colour of a one part hash", () => {
    // 1 x 1, average #ff0000: 16711680 in base 83.
    const hash = "00TI:j";
    const [pixel] = blurhashPixels(hash, 1)!;
    expect(pixel).toEqual([255, 0, 0]);
  });

  test("refuses what is not a BlurHash", () => {
    expect(blurhashPixels("")).toBeNull();
    expect(blurhashPixels("not a hash")).toBeNull();
    expect(blurhashPixels(DUNE.slice(0, -1))).toBeNull();
    expect(blurhashPixels(`${DUNE.slice(0, -1)} `)).toBeNull();
  });
});

describe("titleColorFromBlurhashes", () => {
  test("gives Dune an orange and The Rings of Power a blue", () => {
    const dune = degrees(titleColorFromBlurhashes([DUNE]));
    expect(dune).toBeGreaterThan(30);
    expect(dune).toBeLessThan(65);
    const rings = degrees(titleColorFromBlurhashes([RINGS_OF_POWER]));
    expect(rings).toBeGreaterThan(245);
    expect(rings).toBeLessThan(290);
  });

  test("moves on to the next image when the first has no colour", () => {
    expect(titleColorFromBlurhashes([null, BLACK_AND_WHITE, DUNE])).toBe(
      titleColorFromBlurhashes([DUNE]),
    );
  });

  test("is marigold when no image has a colour", () => {
    expect(titleColorFromBlurhashes([BLACK_AND_WHITE])).toBe(BRAND_MARIGOLD);
    expect(titleColorFromBlurhashes([undefined])).toBe(BRAND_MARIGOLD);
    expect(titleColorFromBlurhashes([])).toBe(BRAND_MARIGOLD);
  });
});
