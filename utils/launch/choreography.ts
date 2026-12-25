import {
  LAUNCH_DURATION,
  LAUNCH_EXIT_MS,
  LAUNCH_LAUGH_EVERY,
} from "@/constants/Launch";

export type LaunchAnimation = "dressed" | "tip" | "laugh";

/**
 * Where every piece of the logo is at one moment. Distances are in stage
 * units from the middle of the screen (`LAUNCH_UNIT` points each), except the
 * hat's, which are in the logo's own units, inside the turning body.
 */
export type LaunchPose = {
  x: number;
  y: number;
  rotate: number;
  scaleX: number;
  scaleY: number;
  opacity: number;
  eye: number;
  hatX: number;
  hatY: number;
  hatRotate: number;
  hatScale: number;
  tieY: number;
  tieRotate: number;
  tieScale: number;
  letters: { y: number; opacity: number }[];
};

/** Points per stage unit. */
export const LAUNCH_UNIT = 0.437;
/** Stage units per unit of the logo's drawing. */
export const MARK_SCALE = 0.5;
/** The middle of the mark at rest, which centres the mark and the name. */
export const MARK_Y = -82;
/** From the middle of the mark to the point the hat turns on. */
export const HAT_PIVOT = { x: -7, y: -159 };
const LETTERS = 5;
/** How far from the edge of the screen he plants himself on the wall. */
const WALL_INSET = 220;

const clamp = (x: number) => {
  "worklet";
  return Math.max(0, Math.min(1, x));
};
/** How far `t` is from `from` to `to`, 0 to 1. */
const span = (t: number, from: number, to: number) => {
  "worklet";
  return clamp((t - from) / (to - from));
};
const mix = (a: number, b: number, p: number) => {
  "worklet";
  return a + (b - a) * p;
};
const easeIn = (p: number) => {
  "worklet";
  return p * p * p;
};
const easeOut = (p: number) => {
  "worklet";
  return 1 - (1 - p) ** 3;
};
const easeInOut = (p: number) => {
  "worklet";
  return p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
};
/** Arrives a little past its place, then settles. */
const overshoot = (p: number, amount: number) => {
  "worklet";
  return 1 + (amount + 1) * (p - 1) ** 3 + amount * (p - 1) ** 2;
};
/** Out and back: 0 at both ends, 1 half way. */
const hump = (p: number) => {
  "worklet";
  return p <= 0 || p >= 1 ? 0 : Math.sin(Math.PI * p);
};
const bounce = (p: number) => {
  "worklet";
  if (p < 1 / 2.75) return 7.5625 * p * p;
  if (p < 2 / 2.75) return 7.5625 * (p - 1.5 / 2.75) ** 2 + 0.75;
  if (p < 2.5 / 2.75) return 7.5625 * (p - 2.25 / 2.75) ** 2 + 0.9375;
  return 7.5625 * (p - 2.625 / 2.75) ** 2 + 0.984375;
};
/** A swing that dies down. */
const wobble = (t: number, from: number, to: number, swings: number) => {
  "worklet";
  const p = span(t, from, to);
  return Math.sin(p * Math.PI * 2 * swings) * (1 - p);
};

/** The play button on its own: the system's still picture. */
const stillPose = (): LaunchPose => {
  "worklet";
  return {
    x: 0,
    y: MARK_Y,
    rotate: 0,
    scaleX: 1,
    scaleY: 1,
    opacity: 1,
    eye: 0,
    hatX: 0,
    hatY: 0,
    hatRotate: 0,
    hatScale: 0,
    tieY: 0,
    tieRotate: 0,
    tieScale: 0,
    letters: Array.from({ length: LETTERS }, () => ({ y: 0, opacity: 0 })),
  };
};

const spell = (
  pose: LaunchPose,
  t: number,
  from: number,
  gap: number,
  rise: number,
) => {
  "worklet";
  pose.letters.forEach((letter, i) => {
    const p = span(t, from + i * gap, from + i * gap + 280);
    letter.y = rise * (1 - overshoot(p, 2.4));
    letter.opacity = clamp(p * 4);
  });
};

/** Hat and tie pop on at once, for the two that start already dressed. */
const popOn = (pose: LaunchPose, t: number) => {
  "worklet";
  const hat = span(t, 40, 260);
  const tie = span(t, 90, 310);
  pose.hatScale = hat > 0 ? Math.max(0, overshoot(hat, 2)) : 0;
  pose.tieScale = tie > 0 ? Math.max(0, overshoot(tie, 2)) : 0;
  const eye = span(t, 150, 270);
  pose.eye = eye > 0 ? Math.max(0, overshoot(eye, 2)) : 0;
};

const dressed = (t: number) => {
  "worklet";
  const pose = stillPose();
  const drop = span(t, 60, 340);
  pose.hatScale = t > 60 ? 1 : 0;
  pose.hatY = -3800 * (1 - easeIn(drop));
  pose.hatRotate = -26 * (1 - overshoot(span(t, 340, 590), 3));
  const squash = hump(span(t, 340, 540));
  pose.scaleY = 1 - 0.13 * squash;
  pose.scaleX = 1 + 0.09 * squash;
  const tie = span(t, 380, 720);
  pose.tieScale = tie > 0 ? Math.max(0, overshoot(tie, 2.2)) : 0;
  pose.tieRotate = -300 * (1 - easeOut(tie));
  const eye = span(t, 620, 750);
  pose.eye = eye > 0 ? Math.max(0, overshoot(eye, 3)) : 0;
  spell(pose, t, 600, 50, 70);
  return pose;
};

const tip = (t: number) => {
  "worklet";
  const pose = stillPose();
  popOn(pose, t);
  spell(pose, t, 80, 35, 50);
  const lift =
    overshoot(span(t, 320, 550), 1.5) * (1 - bounce(span(t, 770, 1050)));
  pose.hatX = 167 * lift;
  pose.hatY = -211 * lift;
  pose.hatRotate = 30 * lift;
  pose.rotate =
    7 * easeInOut(span(t, 340, 550)) * (1 - easeInOut(span(t, 750, 970)));
  pose.eye *=
    1 - 0.9 * easeInOut(span(t, 480, 560)) * (1 - easeInOut(span(t, 730, 810)));
  pose.scaleY = 1 - 0.05 * hump(span(t, 870, 1010));
  pose.tieRotate = wobble(t, 520, 1120, 2) * 8;
  return pose;
};

const laugh = (t: number, halfWidth: number) => {
  "worklet";
  const pose = stillPose();
  popOn(pose, t);
  const wall = halfWidth - WALL_INSET;
  // He leans back, sprints, and runs up the side of the screen.
  if (t < 640) {
    const back = easeInOut(span(t, 200, 380));
    const run = span(t, 380, 640);
    pose.x = mix(-70 * back, wall - 50, easeIn(run) * 0.5 + run * 0.5);
    pose.y = MARK_Y - 40 * Math.abs(Math.sin(run * Math.PI * 2));
    pose.rotate = mix(-10 * back, 12, clamp(run * 3));
  } else if (t < 900) {
    const climb = span(t, 640, 900);
    pose.x = mix(wall - 50, wall, easeOut(clamp(climb * 2)));
    pose.y = mix(MARK_Y, MARK_Y - 440, easeOut(climb));
    pose.rotate = mix(12, -90, easeOut(clamp(climb * 2.2)));
  } else {
    const flip = span(t, 900, 1370);
    pose.x = mix(wall, 0, flip);
    pose.y =
      mix(MARK_Y - 440, MARK_Y, easeIn(flip) * 0.75 + flip * 0.25) -
      170 * hump(flip);
    pose.rotate = mix(-90, -360, easeInOut(flip));

    // The hat leaves his head at the top of the wall and lands after him, so
    // its path is its own: put back into the turning body's frame here.
    const fly = span(t, 900, 1700);
    if (fly < 1) {
      const worldX =
        mix(
          wall + HAT_PIVOT.y * MARK_SCALE,
          HAT_PIVOT.x * MARK_SCALE,
          easeOut(fly),
        ) - pose.x;
      const worldY =
        mix(
          MARK_Y - 440 - HAT_PIVOT.x * MARK_SCALE,
          MARK_Y + HAT_PIVOT.y * MARK_SCALE,
          fly * fly,
        ) -
        430 * hump(fly) -
        pose.y;
      const back = (-pose.rotate * Math.PI) / 180;
      const cos = Math.cos(back);
      const sin = Math.sin(back);
      pose.hatX = (worldX * cos - worldY * sin) / MARK_SCALE - HAT_PIVOT.x;
      pose.hatY = (worldX * sin + worldY * cos) / MARK_SCALE - HAT_PIVOT.y;
      pose.hatRotate = mix(-90, -720, easeOut(fly)) - pose.rotate;
    } else {
      pose.hatRotate = wobble(t, 1700, 1960, 1.5) * 12;
    }
  }
  const running = span(t, 380, 480) * (1 - span(t, 1300, 1370));
  pose.tieRotate =
    16 * Math.sin(t / 38) * running + wobble(t, 1370, 1840, 2) * 18;
  const landing = hump(span(t, 1370, 1560));
  pose.scaleY = 1 - 0.2 * landing - 0.07 * hump(span(t, 1700, 1830));
  pose.scaleX = 1 + 0.14 * landing;
  pose.eye *= 1 - 0.9 * hump(span(t, 1730, 1900));
  spell(pose, t, 1390, 45, 120);
  return pose;
};

/**
 * The logo `t` milliseconds into an animation and `exit` milliseconds into the
 * way out. The way out adds to whatever the animation was doing, so a tap can
 * cut in anywhere. `halfWidth` is half the screen, in stage units.
 */
export const launchPose = (
  animation: LaunchAnimation | null,
  t: number,
  exit: number,
  halfWidth: number,
): LaunchPose => {
  "worklet";
  const pose =
    animation === null
      ? stillPose()
      : animation === "dressed"
        ? dressed(t)
        : animation === "tip"
          ? tip(t)
          : laugh(t, halfWidth);
  if (exit <= 0) return pose;
  const away = easeOut(span(exit, 0, 280));
  pose.hatY -= 1000 * easeIn(span(exit, 0, 320));
  pose.hatRotate += 50 * away;
  pose.tieY += 1600 * easeIn(span(exit, 0, 360));
  pose.tieRotate += 60 * away;
  pose.eye *= 1 - span(exit, 0, 60);
  pose.opacity = 1 - span(exit, 170, 280);
  pose.letters.forEach((letter, i) => {
    letter.opacity *= 1 - span(exit, i * 20, 150 + i * 20);
    letter.y += 60 * away;
  });
  return pose;
};

/** Of the triangle inside the face's thick round outline, in logo units. */
const FACE_INRADIUS = 122;

/**
 * How far the window's three sides are from its middle, in stage units.
 * It starts inside the face, and ends past the corners of the screen.
 */
export const launchWindow = (exit: number, halfDiagonal: number) => {
  "worklet";
  const p = easeIn(span(exit, 40, LAUNCH_EXIT_MS));
  return mix(FACE_INRADIUS * 0.45, halfDiagonal * 1.25 - MARK_Y, p);
};
/** Which animation a launch plays, counting from 1. */
export const chooseLaunchAnimation = (launch: number): LaunchAnimation => {
  if ((launch - 1) % LAUNCH_LAUGH_EVERY === 0) return "laugh";
  return launch % 2 === 0 ? "dressed" : "tip";
};

export const launchDuration = (animation: LaunchAnimation | null) =>
  animation === null ? 0 : LAUNCH_DURATION[animation];
