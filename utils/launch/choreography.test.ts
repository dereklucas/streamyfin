import {
  LAUNCH_DURATION,
  LAUNCH_EXIT_MS,
  LAUNCH_LAUGH_EVERY,
} from "@/constants/Launch";
import {
  chooseLaunchAnimation,
  type LaunchAnimation,
  launchPose,
  launchWindow,
  MARK_Y,
} from "@/utils/launch/choreography";

const HALF_WIDTH = 460;
const all: LaunchAnimation[] = ["dressed", "tip", "laugh"];

describe("which animation a launch plays", () => {
  it("plays the backflip on the first launch, then rarely", () => {
    const launches = Array.from({ length: 3 * LAUNCH_LAUGH_EVERY }, (_, i) =>
      chooseLaunchAnimation(i + 1),
    );
    expect(launches[0]).toBe("laugh");
    expect(launches.filter((name) => name === "laugh")).toHaveLength(3);
  });

  it("takes turns between the other two", () => {
    expect([2, 3, 4, 5].map(chooseLaunchAnimation)).toEqual([
      "dressed",
      "tip",
      "dressed",
      "tip",
    ]);
  });
});

describe.each(all)("%s", (animation) => {
  it("starts on the system's still: the bare play button", () => {
    // Only what shows: a hidden piece may wait anywhere.
    const pose = launchPose(animation, 0, 0, HALF_WIDTH);
    const face = { x: 0, y: MARK_Y, rotate: 0, scaleX: 1, scaleY: 1 };
    for (const [key, value] of Object.entries({ ...face, opacity: 1 })) {
      expect(pose[key as keyof typeof face]).toBeCloseTo(value, 6);
    }
    expect([pose.hatScale, pose.tieScale, pose.eye]).toEqual([0, 0, 0]);
    expect(pose.letters.every(({ opacity }) => opacity === 0)).toBe(true);
  });

  it("ends fully dressed, in place, with the name spelled out", () => {
    const pose = launchPose(
      animation,
      LAUNCH_DURATION[animation],
      0,
      HALF_WIDTH,
    );
    const rest = { x: 0, y: MARK_Y, scaleX: 1, scaleY: 1, eye: 1 };
    const worn = { hatX: 0, hatY: 0, hatRotate: 0, hatScale: 1, tieScale: 1 };
    for (const [key, value] of Object.entries({ ...rest, ...worn })) {
      expect(pose[key as keyof typeof rest]).toBeCloseTo(value, 3);
    }
    expect(Math.abs(pose.rotate % 360)).toBeCloseTo(0, 3);
    for (const letter of pose.letters) {
      expect(letter.opacity).toBe(1);
      expect(letter.y).toBeCloseTo(0, 3);
    }
  });

  it("can be left at any moment without a jump", () => {
    for (let t = 0; t <= LAUNCH_DURATION[animation]; t += 50) {
      const before = launchPose(animation, t, 0, HALF_WIDTH);
      const after = launchPose(animation, t, 0.01, HALF_WIDTH);
      expect(Math.abs(after.hatY - before.hatY)).toBeLessThan(1);
      expect(Math.abs(after.x - before.x)).toBeLessThan(1);
      expect(after.opacity).toBe(1);
    }
  });
});

it("keeps the backflip on the screen, whatever its width", () => {
  for (const half of [430, HALF_WIDTH, 1575]) {
    for (let t = 0; t <= LAUNCH_DURATION.laugh; t += 20) {
      expect(launchPose("laugh", t, 0, half).x).toBeLessThanOrEqual(half - 220);
    }
  }
});

it("hands the hat over at the top of the wall without a jump", () => {
  const before = launchPose("laugh", 899.9, 0, HALF_WIDTH);
  const after = launchPose("laugh", 900.1, 0, HALF_WIDTH);
  expect(Math.abs(after.hatX - before.hatX)).toBeLessThan(5);
  expect(Math.abs(after.hatY - before.hatY)).toBeLessThan(5);
});

it("opens past the corners of the screen", () => {
  const halfDiagonal = 1100;
  expect(launchWindow(0, halfDiagonal)).toBeLessThan(60);
  expect(launchWindow(LAUNCH_EXIT_MS, halfDiagonal)).toBeGreaterThan(
    halfDiagonal - MARK_Y,
  );
});
