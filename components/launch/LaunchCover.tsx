import * as Linking from "expo-linking";
import * as SplashScreen from "expo-splash-screen";
import { useAtomValue } from "jotai";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AppState,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  runOnJS,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, G, Path, Rect } from "react-native-svg";
import {
  HAT_BAND,
  HAT_BRIM,
  HAT_CROWN,
  LETTERS,
  TIE_WING,
} from "@/components/launch/logoPaths";
import {
  LAUNCH_BACKGROUND_COLOR,
  LAUNCH_COUNT_KEY,
  LAUNCH_EXIT_MS,
  LAUNCH_FADE_MS,
} from "@/constants/Launch";
import { launchReadyAtom } from "@/utils/atoms/launch";
import {
  chooseLaunchAnimation,
  HAT_PIVOT,
  LAUNCH_UNIT,
  type LaunchAnimation,
  type LaunchPose,
  launchDuration,
  launchPose,
  launchWindow,
  MARK_SCALE,
  MARK_Y,
} from "@/utils/launch/choreography";
import { storage } from "@/utils/mmkv";
import { Notifications } from "@/utils/notifications";

const IVORY = "#FFF4E0";
const RED = "#D2322D";
const MARIGOLD = "#F6B72B";
const EYE = "#2A1C22";

/** The logo's drawing is a square of this many units around its middle. */
const BOX = 1008;
const BOX_TOP = 15;
/** Points per unit of the logo's drawing. */
const MARK_POINTS = MARK_SCALE * LAUNCH_UNIT;
const BOX_SIZE = BOX * MARK_POINTS;
const EYE_AT = { x: 29 * MARK_POINTS, y: -36.2 * MARK_POINTS };
const HAT_AT = { x: HAT_PIVOT.x * MARK_POINTS, y: HAT_PIVOT.y * MARK_POINTS };
const TIE_AT = { x: -79 * MARK_POINTS, y: 275 * MARK_POINTS };

/** The name's drawing, and where its baseline sits below the middle. */
const WORD = { left: 27, top: -470, width: 2600, height: 500 };
const WORD_POINTS = 0.21 * LAUNCH_UNIT;
const WORD_BASELINE = 273 * LAUNCH_UNIT;

/** The middle of the face, from the middle of the screen. */
const FACE_AT = {
  x: -12.2 * MARK_POINTS,
  y: MARK_Y * LAUNCH_UNIT + 21.4 * MARK_POINTS,
};
/** Which way each side of the play button faces. */
const SIDES = ["-90deg", "27.15deg", "152.85deg"];

/** The cover plays once a process, not again when the root mounts again. */
let finished = false;

/** Someone who tapped a link or a notification is on their way somewhere. */
const openedForSomething = () => {
  const url = Linking.getLinkingURL();
  return (
    (!!url && !url.includes("expo-development-client")) ||
    !!Notifications?.getLastNotificationResponse?.()
  );
};

const countLaunch = () => {
  const launch = (storage.getNumber(LAUNCH_COUNT_KEY) ?? 0) + 1;
  storage.set(LAUNCH_COUNT_KEY, launch);
  return launch;
};

type Frame = { value: LaunchPose };

const Letter = ({ index, frame }: { index: number; frame: Frame }) => {
  const style = useAnimatedStyle(() => {
    const letter = frame.value.letters[index];
    return {
      opacity: letter.opacity,
      transform: [{ translateY: letter.y * LAUNCH_UNIT }],
    };
  });
  return (
    <Animated.View style={[styles.word, style]}>
      <Svg
        width='100%'
        height='100%'
        viewBox={`${WORD.left} ${WORD.top} ${WORD.width} ${WORD.height}`}
      >
        <Path d={LETTERS[index]} fill={IVORY} />
      </Svg>
    </Animated.View>
  );
};

/**
 * One side of the window in the face: a sheet that covers everything beyond
 * it. Three of them leave a play button open, and moving them apart costs no
 * drawing, where a hole cut in a full screen picture is drawn again each frame.
 */
const Side = ({
  turn,
  reach,
  distance,
}: {
  turn: string;
  reach: number;
  distance: { value: number };
}) => {
  const style = useAnimatedStyle(() => ({
    transform: [
      { rotate: turn },
      { translateY: -(reach / 2 + distance.value * LAUNCH_UNIT) },
    ],
  }));
  return (
    <Animated.View
      style={[
        styles.background,
        {
          position: "absolute",
          width: reach,
          height: reach,
          left: FACE_AT.x - reach / 2,
          top: FACE_AT.y - reach / 2,
        },
        style,
      ]}
    />
  );
};

const markSvg = {
  width: "100%",
  height: "100%",
  viewBox: `0 ${BOX_TOP} ${BOX} ${BOX}`,
} as const;
/** The transform docs/brand/mark-on-dark.svg draws the whole mark in. */
const MARK_TRANSFORM = "translate(56 40) scale(0.9)";

function Cover({ onDone }: { onDone: () => void }) {
  const ready = useAtomValue(launchReadyAtom);
  const reducedMotion = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const [animation, setAnimation] = useState<LaunchAnimation | null>(null);
  const [played, setPlayed] = useState(false);
  const [opening, setOpening] = useState(false);
  const started = useRef(false);
  const time = useSharedValue(0);
  const exit = useSharedValue(0);
  const opacity = useSharedValue(1);

  const start = useCallback(() => {
    if (started.current) return;
    started.current = true;
    if (reducedMotion || openedForSomething()) {
      setPlayed(true);
      return;
    }
    const chosen = chooseLaunchAnimation(countLaunch());
    const duration = launchDuration(chosen);
    setAnimation(chosen);
    time.value = withTiming(
      duration,
      { duration, easing: Easing.linear, reduceMotion: ReduceMotion.Never },
      (done) => {
        "worklet";
        if (done) runOnJS(setPlayed)(true);
      },
    );
  }, [reducedMotion, time]);

  // The system may start the app in the background, for a download or a
  // notification: the animation waits for someone to see it.
  useEffect(() => {
    if (AppState.currentState !== "background") return;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") start();
    });
    return () => subscription.remove();
  }, [start]);

  const onLayout = useCallback(() => {
    // The first frame is the system's still, so it can go without a fade.
    requestAnimationFrame(() => {
      SplashScreen.hide();
      if (AppState.currentState !== "background") start();
    });
  }, [start]);

  useEffect(() => {
    if (!ready || !played || opening) return;
    setOpening(true);
    cancelAnimation(time);
    const done = (completed?: boolean) => {
      "worklet";
      if (completed) runOnJS(onDone)();
    };
    if (reducedMotion) {
      opacity.value = withTiming(
        0,
        { duration: LAUNCH_FADE_MS, reduceMotion: ReduceMotion.Never },
        done,
      );
      return;
    }
    exit.value = withTiming(
      LAUNCH_EXIT_MS,
      {
        duration: LAUNCH_EXIT_MS,
        easing: Easing.linear,
        reduceMotion: ReduceMotion.Never,
      },
      done,
    );
  }, [ready, played, opening, reducedMotion, time, exit, opacity, onDone]);

  const halfWidth = width / 2 / LAUNCH_UNIT;
  const diagonal = Math.hypot(width, height);
  const frame = useDerivedValue(() =>
    launchPose(animation, time.value, exit.value, halfWidth),
  );
  const distance = useDerivedValue(() =>
    launchWindow(exit.value, diagonal / 2 / LAUNCH_UNIT),
  );

  const coverStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const markStyle = useAnimatedStyle(() => {
    const pose = frame.value;
    return {
      opacity: pose.opacity,
      transform: [
        { translateX: pose.x * LAUNCH_UNIT },
        // A squash keeps his chin where it is.
        { translateY: (pose.y + (1 - pose.scaleY) * 204) * LAUNCH_UNIT },
        { rotate: `${pose.rotate}deg` },
        { scaleX: pose.scaleX },
        { scaleY: pose.scaleY },
      ],
    };
  });
  const eyeStyle = useAnimatedStyle(() => {
    const { eye } = frame.value;
    return {
      opacity: eye > 0 ? 1 : 0,
      transform: [
        { translateX: EYE_AT.x },
        { translateY: EYE_AT.y },
        // A shut eye is a line, a little wider than the eye.
        { scaleX: 1 + 0.5 * Math.max(0, 1 - eye) },
        { scaleY: Math.max(eye, 0.3) },
        { translateX: -EYE_AT.x },
        { translateY: -EYE_AT.y },
      ],
    };
  });
  const hatStyle = useAnimatedStyle(() => {
    const pose = frame.value;
    return {
      opacity: pose.hatScale > 0 ? 1 : 0,
      transform: [
        { translateX: pose.hatX * MARK_POINTS + HAT_AT.x },
        { translateY: pose.hatY * MARK_POINTS + HAT_AT.y },
        { rotate: `${pose.hatRotate}deg` },
        { scale: Math.max(pose.hatScale, 0.001) },
        { translateX: -HAT_AT.x },
        { translateY: -HAT_AT.y },
      ],
    };
  });
  const tieStyle = useAnimatedStyle(() => {
    const pose = frame.value;
    return {
      opacity: pose.tieScale > 0 ? 1 : 0,
      transform: [
        { translateX: TIE_AT.x },
        { translateY: pose.tieY * MARK_POINTS + TIE_AT.y },
        { rotate: `${pose.tieRotate}deg` },
        { scale: Math.max(pose.tieScale, 0.001) },
        { translateX: -TIE_AT.x },
        { translateY: -TIE_AT.y },
      ],
    };
  });

  return (
    <Animated.View
      testID='launch-cover'
      // Once it opens, touches belong to the app.
      pointerEvents={opening ? "none" : "auto"}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility='no-hide-descendants'
      onLayout={onLayout}
      style={[
        styles.cover,
        (!opening || reducedMotion) && styles.background,
        coverStyle,
      ]}
    >
      <Pressable
        testID='launch-skip'
        accessible={false}
        style={StyleSheet.absoluteFill}
        onPress={() => setPlayed(true)}
      />
      <View pointerEvents='none' style={styles.middle}>
        {opening &&
          !reducedMotion &&
          SIDES.map((turn) => (
            <Side
              key={turn}
              turn={turn}
              reach={diagonal * 3}
              distance={distance}
            />
          ))}
        <Animated.View style={[styles.mark, markStyle]}>
          <Svg {...markSvg}>
            <G transform={MARK_TRANSFORM}>
              <Path
                d='M362 356L752 556L362 756Z'
                fill={IVORY}
                stroke={IVORY}
                strokeWidth={96}
                strokeLinejoin='round'
              />
            </G>
          </Svg>
          <Animated.View style={[StyleSheet.absoluteFill, eyeStyle]}>
            <Svg {...markSvg}>
              <G transform={MARK_TRANSFORM}>
                <Circle cx={530} cy={492} r={27} fill={EYE} />
              </G>
            </Svg>
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, hatStyle]}>
            <Svg {...markSvg}>
              <G
                transform={`${MARK_TRANSFORM} translate(10 -64) rotate(-12 480 400)`}
              >
                <Path d={HAT_CROWN} fill={RED} />
                <Path d={HAT_BAND} fill={MARIGOLD} />
                <Path d={HAT_BRIM} fill={RED} />
              </G>
            </Svg>
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, tieStyle]}>
            <Svg {...markSvg}>
              <G
                transform={`${MARK_TRANSFORM} translate(410 838) rotate(-8) scale(0.66)`}
              >
                <Path d={TIE_WING} fill={RED} />
                <Path d={TIE_WING} fill={RED} transform='scale(-1 1)' />
                <Rect
                  x={-74}
                  y={-86}
                  width={148}
                  height={172}
                  rx={46}
                  fill={MARIGOLD}
                />
              </G>
            </Svg>
          </Animated.View>
        </Animated.View>
        {LETTERS.map((_, index) => (
          <Letter key={index} index={index} frame={frame} />
        ))}
      </View>
    </Animated.View>
  );
}

/**
 * Cosmo, between the system's still launch picture and the app, on phones and
 * tablets. It opens once the app has settled on its first screen and the
 * animation has played, or at once on a tap.
 */
export function LaunchCover() {
  const [done, setDone] = useState(finished);
  const onDone = useCallback(() => {
    finished = true;
    setDone(true);
  }, []);
  if (Platform.isTV || done) return null;
  return <Cover onDone={onDone} />;
}

const styles = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFill, zIndex: 9999, overflow: "hidden" },
  background: { backgroundColor: LAUNCH_BACKGROUND_COLOR },
  middle: { position: "absolute", left: "50%", top: "50%" },
  mark: {
    position: "absolute",
    width: BOX_SIZE,
    height: BOX_SIZE,
    left: -BOX_SIZE / 2,
    top: -BOX_SIZE / 2,
  },
  word: {
    position: "absolute",
    width: WORD.width * WORD_POINTS,
    height: WORD.height * WORD_POINTS,
    left: (-WORD.width * WORD_POINTS) / 2,
    top: WORD_BASELINE + WORD.top * WORD_POINTS,
  },
});
