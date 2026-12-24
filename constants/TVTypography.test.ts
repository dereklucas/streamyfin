import { TVTypography } from "@/constants/TVTypography";

// What the Default text size setting multiplies the base values by.
const DEFAULT_SCALE = 0.7;
// Caption 2, the smallest text style tvOS has, in points on a 1920x1080 screen.
const TVOS_SMALLEST = 23;

test("at the default setting nothing is smaller than tvOS's own smallest text", () => {
  for (const size of Object.values(TVTypography))
    expect(Math.round(size * DEFAULT_SCALE)).toBeGreaterThanOrEqual(
      TVOS_SMALLEST,
    );
});

test("each level stands above the next one down", () => {
  const { display, title, heading, body, callout } = TVTypography;
  const sizes = [display, title, heading, body, callout];
  expect(sizes).toEqual([...sizes].sort((a, b) => b - a));
});
