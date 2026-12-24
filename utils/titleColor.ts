/**
 * The colour of a film or show, made to sit beside the app's marigold: the
 * artwork gives the hue, the palette gives the strength. Artwork alone is not
 * enough, its literal colour is often a dull tan or a grey.
 */
import { BRAND_INK, BRAND_MARIGOLD, TITLE_COLOR } from "@/constants/TitleColor";

type Rgb = readonly [number, number, number];
type Oklch = { l: number; c: number; h: number };

const toLinear = (v: number) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const toByte = (v: number) =>
  Math.round(
    255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055),
  );

export const rgbToOklch = ([red, green, blue]: Rgb): Oklch => {
  const r = toLinear(red);
  const g = toLinear(green);
  const b = toLinear(blue);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    c: Math.hypot(a, bb),
    h: Math.atan2(bb, a),
  };
};

const oklchToLinear = ({ l, c, h }: Oklch): Rgb => {
  const a = c * Math.cos(h);
  const b = c * Math.sin(h);
  const x = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const y = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const z = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z,
    -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z,
    -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z,
  ];
};

const inGamut = (color: Oklch) =>
  oklchToLinear(color).every((v) => v >= -0.0005 && v <= 1.0005);

const luminance = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const INK_LUMINANCE = luminance(
  BRAND_INK.slice(1)
    .match(/../g)!
    .map((v) => toLinear(Number.parseInt(v, 16))) as unknown as Rgb,
);
const contrastWithInk = (color: Oklch) =>
  (luminance(oklchToLinear(color)) + 0.05) / (INK_LUMINANCE + 0.05);

const toHex = (color: Oklch) =>
  `#${oklchToLinear(color)
    .map((v) =>
      toByte(Math.min(1, Math.max(0, v)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

const strongestChroma = (l: number, h: number) => {
  let c = 0;
  while (c < 0.4 && inGamut({ l, c: c + 0.004, h })) c += 0.004;
  return c;
};

/**
 * A hue at the palette's strength. A hue is only itself at some lightnesses (a
 * light red is pink, a dark yellow is brown), so within the band it takes the
 * lightness where a screen shows it at its most vivid.
 */
export const paletteColorForHue = (h: number, sourceChroma: number): string => {
  let l: number = TITLE_COLOR.maxLightness;
  let strongest = 0;
  for (let step = 0; ; step++) {
    const candidate = TITLE_COLOR.minLightness + step * 0.01;
    if (candidate > TITLE_COLOR.maxLightness + 0.001) break;
    const chroma = strongestChroma(candidate, h);
    const readable =
      contrastWithInk({ l: candidate, c: chroma, h }) >=
      TITLE_COLOR.minContrast;
    if (readable && chroma > strongest) {
      strongest = chroma;
      l = candidate;
    }
  }
  const wanted = Math.min(
    TITLE_COLOR.maxChroma,
    Math.max(TITLE_COLOR.minChroma, sourceChroma),
  );
  return toHex({ l, c: Math.min(wanted, strongest), h });
};

/**
 * The title colour of an artwork's pixels, or null when it has no colour of
 * its own: black and white art, or a tint too weak to call a colour.
 */
export const titleColorFromPixels = (pixels: readonly Rgb[]): string | null => {
  const bins = Array.from({ length: TITLE_COLOR.hueBins }, () => ({
    weight: 0,
    x: 0,
    y: 0,
    chroma: 0,
  }));
  let total = 0;
  for (const pixel of pixels) {
    const { l, c, h } = rgbToOklch(pixel);
    // Near black and near white carry a hue nobody sees.
    if (l < 0.2 || l > 0.97 || c < TITLE_COLOR.visibleChroma) continue;
    // Vivid counts for more than large: a poster is remembered by its accent.
    const weight = c * c * Math.min(1, l / 0.5);
    const turn = (h / (2 * Math.PI) + 1) % 1;
    const bin = bins[Math.floor(turn * bins.length) % bins.length];
    bin.weight += weight;
    bin.x += Math.cos(h) * weight;
    bin.y += Math.sin(h) * weight;
    bin.chroma += c * weight;
    total += weight;
  }
  // Written so that no pixels at all, 0 / 0, is no colour either.
  if (!(total / pixels.length >= TITLE_COLOR.minColorfulness)) return null;

  // A hue on the edge of two bins must not lose to a smaller one inside its own.
  const at = (i: number) => bins[(i + bins.length) % bins.length];
  const group = (i: number) => [at(i - 1), at(i), at(i + 1)];
  const sum = (i: number, key: "weight" | "x" | "y" | "chroma") =>
    group(i).reduce((acc, bin) => acc + bin[key], 0);
  let winner = 0;
  for (let i = 1; i < bins.length; i++) {
    if (sum(i, "weight") > sum(winner, "weight")) winner = i;
  }
  const hue = Math.atan2(sum(winner, "y"), sum(winner, "x"));
  return paletteColorForHue(hue, sum(winner, "chroma") / sum(winner, "weight"));
};

const BLURHASH_DIGITS =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%*+,-.:;=?@[]^_{|}~";
const digits83 = (text: string) => {
  let value = 0;
  for (const char of text) {
    const digit = BLURHASH_DIGITS.indexOf(char);
    if (digit < 0) return Number.NaN;
    value = value * 83 + digit;
  }
  return value;
};
const signedSquare = (v: number) => Math.sign(v) * v * v;

/** The pixels a BlurHash stands for, or null when it is not one. */
export const blurhashPixels = (hash: string, size = 16): Rgb[] | null => {
  if (hash.length < 6) return null;
  const sizeFlag = digits83(hash[0]);
  const columns = (sizeFlag % 9) + 1;
  const rows = Math.floor(sizeFlag / 9) + 1;
  if (hash.length !== 4 + 2 * columns * rows) return null;
  const strength = (digits83(hash[1]) + 1) / 166;

  const average = digits83(hash.slice(2, 6));
  const parts: Rgb[] = [
    [
      toLinear(average >> 16),
      toLinear((average >> 8) & 255),
      toLinear(average & 255),
    ],
  ];
  for (let i = 1; i < columns * rows; i++) {
    const value = digits83(hash.slice(4 + i * 2, 6 + i * 2));
    const channel = (v: number) => signedSquare((v - 9) / 9) * strength;
    parts.push([
      channel(Math.floor(value / 361)),
      channel(Math.floor(value / 19) % 19),
      channel(value % 19),
    ]);
  }
  if (parts.some((part) => part.some(Number.isNaN))) return null;

  const pixels: Rgb[] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const color = [0, 0, 0];
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < columns; i++) {
          const wave =
            Math.cos((Math.PI * x * i) / size) *
            Math.cos((Math.PI * y * j) / size);
          for (let k = 0; k < 3; k++) {
            color[k] += parts[j * columns + i][k] * wave;
          }
        }
      }
      const [r, g, b] = color.map((v) => toByte(Math.min(1, Math.max(0, v))));
      pixels.push([r, g, b]);
    }
  }
  return pixels;
};

/**
 * The colour of a title, from the first of its images that has one: the
 * server sends a BlurHash with each, so nothing is downloaded and the button
 * has its colour on the first frame. Marigold when none has a colour.
 */
export const titleColorFromBlurhashes = (
  hashes: readonly (string | null | undefined)[],
): string => {
  for (const hash of hashes) {
    const pixels = hash ? blurhashPixels(hash) : null;
    const color = pixels ? titleColorFromPixels(pixels) : null;
    if (color) return color;
  }
  return BRAND_MARIGOLD;
};
