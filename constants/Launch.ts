import { BRAND_INK } from "@/constants/TitleColor";

/**
 * The phone and tablet launch screen: a still picture the system shows, then
 * `components/launch/LaunchCover.tsx`, whose first frame is the same picture.
 * `constants/Launch.test.ts` pins `app.json` to the values here.
 */
export const LAUNCH_BACKGROUND_COLOR = BRAND_INK;

/** Cosmo's bare face, a play button, drawn from docs/brand/launch-still.svg. */
export const LAUNCH_STILL_ASSET = "./assets/images/launch-still.png";

/** The still's width in points. Its face sits where the cover draws it. */
export const LAUNCH_STILL_WIDTH = 240;

/** Counts the launches that played an animation. */
export const LAUNCH_COUNT_KEY = "launchAnimationCount";

/**
 * The first launch gets the backflip, then one in this many. It is a treat:
 * the user asked for it to stay rare.
 */
export const LAUNCH_LAUGH_EVERY = 30;

/** How long each animation runs before the app may open, in milliseconds. */
export const LAUNCH_DURATION = { dressed: 1150, tip: 1150, laugh: 1960 };

/** The face growing into a window onto the app. */
export const LAUNCH_EXIT_MS = 520;

/** With Reduce Motion on, the still fades into the app instead. */
export const LAUNCH_FADE_MS = 250;
