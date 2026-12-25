import { Feather, Ionicons } from "@expo/vector-icons";
import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client";
import { LinearGradient } from "expo-linear-gradient";
import { useAtomValue, useStore } from "jotai";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, TouchableOpacity, View } from "react-native";
import Animated, {
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import {
  PLAY_STARTING_DELAY,
  PLAY_STARTING_OPACITY,
  PLAY_STARTING_SWEEP_DURATION,
} from "@/constants/Playback";
import { BRAND_INK, BRAND_MARIGOLD } from "@/constants/TitleColor";
import { useActionSheet } from "@/hooks/useActionSheet";
import useRouter from "@/hooks/useAppRouter";
import { useHaptic } from "@/hooks/useHaptic";
import { usePlayMedia } from "@/hooks/usePlayMedia";
import {
  CastMediaPlayerState,
  type RemoteTarget,
  useCastMediaStatus,
  useRemoteTarget,
} from "@/modules/mpv-player/src/cast";
import { getDownloadedItemById } from "@/providers/Downloads/database";
import { apiAtom, userAtom } from "@/providers/JellyfinProvider";
import { useNativePlayer } from "@/providers/NativePlayerProvider";
import { useOfflineMode } from "@/providers/OfflineModeProvider";
import { useSyncPlay } from "@/providers/SyncPlayProvider";
import { useSettings } from "@/utils/atoms/settings";
import { toBitrateRequest } from "@/utils/bitrate";
import { parseReceiverCustomData } from "@/utils/cast/jellyfinReceiver";
import {
  choosePlay,
  currentPlayChoice,
  holdForTarget,
  isLatestPlayChoice,
  resolvePlay,
  waitForTarget,
} from "@/utils/cast/playTarget";
import { logAndCaptureError } from "@/utils/log";
import type { PlayRequest } from "@/utils/nativePlayer/playRequest";
import { playWithCompleteItem } from "@/utils/nativePlayer/playWithCompleteItem";
import { playLabel } from "@/utils/playLabel";
import { openRemotePlayer } from "@/utils/remotePlayer/openRemotePlayer";
import { playOnRemote } from "@/utils/remotePlayer/playOnRemote";
import { formatDuration } from "@/utils/time";
import { Text } from "./common/Text";
import type { SelectedOptions } from "./ItemContent";

interface Props extends React.ComponentProps<typeof TouchableOpacity> {
  item: BaseItemDto;
  selectedOptions: SelectedOptions;
  /** The title's colour. Its text is always the brand's ink. */
  color?: string;
  /** On a show's page the button says which episode it plays. */
  namesEpisode?: boolean;
  /** The item holds everything the player reads, so it is handed over instead of fetched again. */
  itemIsComplete?: boolean;
  /** Waits for the complete item when it has not arrived yet; null or a failure leaves it to the player. */
  loadCompleteItem?: () => Promise<BaseItemDto | null>;
}

/** The light band's width, in percent of the button. */
const SWEEP_BAND_WIDTH = 40;

/** One press that is starting playback, from its first work to the player on screen, or to the TV's answer. */
interface StartingRun {
  /** The play choice the press holds: a newer one takes over. */
  choice: number;
  /** The press sends to the Cast or remote target: a play here takes over from it. */
  toTarget: boolean;
}

/** A soft light band that crosses the button and comes back for as long as it is mounted. */
const StartingSweep: React.FC = () => {
  const sweep = useSharedValue(0);
  useEffect(() => {
    sweep.value = withRepeat(
      withTiming(1, { duration: PLAY_STARTING_SWEEP_DURATION }),
      -1,
      true,
    );
    return () => cancelAnimation(sweep);
  }, [sweep]);
  const bandStyle = useAnimatedStyle(() => ({
    left: `${interpolate(sweep.value, [0, 1], [-SWEEP_BAND_WIDTH, 100])}%`,
  }));
  return (
    <Animated.View
      testID='play-button-starting-sweep'
      pointerEvents='none'
      style={[
        bandStyle,
        {
          position: "absolute",
          top: 0,
          bottom: 0,
          width: `${SWEEP_BAND_WIDTH}%`,
        },
      ]}
    >
      <LinearGradient
        colors={["transparent", "rgba(255,255,255,0.35)", "transparent"]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={{ flex: 1 }}
      />
    </Animated.View>
  );
};

export const PlayButton: React.FC<Props> = ({
  item,
  selectedOptions,
  color = BRAND_MARIGOLD,
  namesEpisode,
  disabled,
  itemIsComplete,
  loadCompleteItem,
}: Props) => {
  const isOffline = useOfflineMode();
  const { showActionSheetWithOptions } = useActionSheet();
  const target = useRemoteTarget();
  const mediaStatus = useCastMediaStatus();
  const { t } = useTranslation();
  const api = useAtomValue(apiAtom);
  const user = useAtomValue(userAtom);

  const { settings } = useSettings();
  const lightHapticFeedback = useHaptic("light");
  const playMedia = usePlayMedia();
  const { returnToPlayer, closePictureInPicture } = useNativePlayer();
  const { enabled: inSyncPlayGroup } = useSyncPlay();
  // Read when a failure comes back, which can be after a group was joined.
  const inGroupRef = useRef(inSyncPlayGroup);
  inGroupRef.current = inSyncPlayGroup;
  const store = useStore();
  const router = useRouter();
  // The press waiting for a connection: one at a time, dropped with the button.
  const pendingWait = useRef<AbortController | null>(null);
  useEffect(() => () => pendingWait.current?.abort(), []);
  // The send on its way to the receiver: nothing shows it until the receiver's first status, and a second press
  // would load the item again on the TV.
  const sending = useRef(false);
  // A play here is the last choice: the press still waiting for the receiver goes, and so does a load that has
  // not sent yet, from this page or one left under it.
  const dropReceiverPress = useCallback(() => {
    pendingWait.current?.abort();
    pendingWait.current = null;
    choosePlay();
  }, []);

  // The press that is starting playback: nothing else starts until it is over, and the button shows it once it
  // takes longer than PLAY_STARTING_DELAY.
  const [starting, setStarting] = useState<StartingRun | null>(null);
  const startingRun = useRef<StartingRun | null>(null);
  const startingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const endStarting = useCallback((run: StartingRun) => {
    if (startingRun.current !== run) return;
    startingRun.current = null;
    if (startingTimer.current) clearTimeout(startingTimer.current);
    startingTimer.current = null;
    setStarting(null);
  }, []);
  const beginStarting = useCallback(
    (choice: number, toTarget: boolean): StartingRun => {
      const run: StartingRun = { choice, toTarget };
      startingRun.current = run;
      if (startingTimer.current) clearTimeout(startingTimer.current);
      startingTimer.current = setTimeout(() => {
        if (startingRun.current === run) setStarting(run);
      }, PLAY_STARTING_DELAY);
      return run;
    },
    [],
  );
  // Leaving the page ends the press's state, and so does another episode picked on it, which keeps this button.
  useEffect(
    () => () => {
      if (startingRun.current) endStarting(startingRun.current);
    },
    [item?.Id, endStarting],
  );

  // Play pressed before the complete item arrived: the button waits for it, so the player does not fetch it again.
  const playHere = useCallback(
    async (request: PlayRequest) => {
      if (startingRun.current && !startingRun.current.toTarget) return false;
      dropReceiverPress();
      const run = beginStarting(currentPlayChoice(), false);
      try {
        return await playWithCompleteItem(
          playMedia,
          request,
          { item, itemIsComplete, loadCompleteItem },
          run.choice,
          () => startingRun.current === run,
        );
      } finally {
        endStarting(run);
      }
    },
    [
      dropReceiverPress,
      playMedia,
      item,
      itemIsComplete,
      loadCompleteItem,
      beginStarting,
      endStarting,
    ],
  );

  const playRequestFor = useCallback(
    (positionTicks: number): PlayRequest => ({
      itemId: item.Id!,
      audioIndex: selectedOptions.audioIndex,
      subtitleIndex: selectedOptions.subtitleIndex,
      mediaSourceId: selectedOptions.mediaSource?.Id ?? undefined,
      bitrateValue: toBitrateRequest(selectedOptions.bitrate),
      offline: isOffline,
      playbackPositionTicks: positionTicks,
    }),
    [item, selectedOptions, isOffline],
  );

  const playOnTarget = useCallback(
    async (positionTicks: number, remote: RemoteTarget, choice: number) => {
      if (sending.current) return;
      sending.current = true;
      const run = beginStarting(choice, true);
      try {
        if (!api || !user?.Id || !item?.Id) {
          Alert.alert(t("player.client_error"), t("player.missing_parameters"));
          return;
        }
        // Another account or a later play choice by then gets nothing sent, and once settled neither the receiver's
        // refusal nor the remote opens over it.
        const isStale = () => {
          const now = store.get(userAtom);
          return (
            !isLatestPlayChoice(choice) ||
            now?.Id !== user.Id ||
            now?.ServerId !== user.ServerId
          );
        };
        const deps = {
          api,
          userId: user.Id,
          store,
          t,
          inGroup: () => inGroupRef.current,
        };
        const play = {
          // The item page loads its item without media sources; the remote menus read the one chosen here.
          item:
            item.MediaSources || !selectedOptions.mediaSource
              ? item
              : { ...item, MediaSources: [selectedOptions.mediaSource] },
          positionTicks,
          mediaSourceId: selectedOptions.mediaSource?.Id ?? undefined,
          audioIndex: selectedOptions.audioIndex,
          subtitleIndex: selectedOptions.subtitleIndex,
        };
        // A film left in its picture in picture window would play on beside the TV.
        await closePictureInPicture();
        // Our remote player opens at once and says a load the TV did not start itself, with Play here: only a
        // screen that could not open is said here.
        const result = await playOnRemote(deps, play, remote, isStale);
        if (result.status === "failed") {
          Alert.alert(t("player.client_error"), result.message);
        }
      } finally {
        sending.current = false;
        endStarting(run);
      }
    },
    [
      api,
      user,
      store,
      item,
      selectedOptions,
      closePictureInPicture,
      t,
      beginStarting,
      endStarting,
    ],
  );

  // One Play action: the target when one is connected, this device otherwise or
  // when asked by a long press. A press while connecting waits for the target.
  const handleNormalPlayFlow = useCallback(
    async (positionTicks: number, longPress = false) => {
      if (!item) return;
      const destination = resolvePlay({
        target,
        offline: isOffline,
        longPress,
      });
      if (destination.where === "target" && target.target) {
        // Before the choice is counted: a press dropped here must not make the send on its way stale.
        if (sending.current || pendingWait.current) return;
        await playOnTarget(positionTicks, target.target, choosePlay());
        return;
      }
      if (destination.where === "waitForTarget") {
        // A second press while one waits adds nothing: the first plays once connected.
        if (pendingWait.current) return;
        const choice = choosePlay();
        const wait = new AbortController();
        pendingWait.current = wait;
        const pressedBy = user?.Id;
        const pressedServer = user?.ServerId;
        // Held until its send went out: the connection would otherwise move the phone's music to the receiver.
        const release = holdForTarget();
        try {
          const settled = await waitForTarget(undefined, undefined, {
            signal: wait.signal,
          });
          if (pendingWait.current === wait) pendingWait.current = null;
          // Gone with its button, another account or server since the press, or a later choice on
          // another page: the receiver would get an item no one asked for any more.
          const now = store.get(userAtom);
          if (
            settled === "aborted" ||
            now?.Id !== pressedBy ||
            now?.ServerId !== pressedServer ||
            !isLatestPlayChoice(choice)
          ) {
            return;
          }
          if (settled !== "timeout" && settled.state === "connected") {
            if (settled.target) {
              await playOnTarget(positionTicks, settled.target, choice);
            }
          } else if (settled === "timeout" || settled.error) {
            // Nothing plays: the connection the press waited for did not come.
            Alert.alert(t("player.client_error"), t("cast.output.failed"));
          }
          // A connection cancelled from the sheet ends without an error: nothing to say.
          return;
        } finally {
          release();
        }
      }
      await playHere(playRequestFor(positionTicks));
    },
    [
      item,
      target,
      isOffline,
      user,
      store,
      playHere,
      playOnTarget,
      playRequestFor,
      t,
    ],
  );

  const startPlayback = useCallback(
    async (positionTicks: number, longPress = false) => {
      if (!item) return;

      const playDownload = () =>
        playHere({
          itemId: item.Id!,
          offline: true,
          playbackPositionTicks: positionTicks,
        });

      // Check if item is downloaded
      const downloadedItem = item.Id
        ? getDownloadedItemById(item.Id)
        : undefined;

      // The button announces the target: the phone's copy matters only to a play here.
      const playsHere =
        resolvePlay({ target, offline: isOffline, longPress }).where === "here";

      // The copy on this device, always. A group plays from the server, which
      // is the one place it cannot stand in.
      if (downloadedItem && (isOffline || (playsHere && !inSyncPlayGroup))) {
        await playDownload();
        return;
      }

      // If not downloaded, proceed with normal flow
      handleNormalPlayFlow(positionTicks, longPress);
    },
    [item, target, isOffline, playHere, handleNormalPlayFlow, inSyncPlayGroup],
  );

  // The receiver plays this very item (its custom data names it; a finished one is idle): Play there is its remote.
  const receiverPlaysItem =
    !!item?.Id &&
    !!mediaStatus &&
    mediaStatus.playerState !== CastMediaPlayerState.IDLE &&
    parseReceiverCustomData(mediaStatus.mediaInfo?.customData).itemId ===
      item.Id;

  const play = useCallback(
    (longPress: boolean) => {
      if (!item) return;
      const { where } = resolvePlay({ target, offline: isOffline, longPress });
      const running = startingRun.current;
      if (running && !(running.toTarget && where === "here")) return;

      lightHapticFeedback();

      // Loading it again restarted it from the saved position, behind the TV, with no remote (iPhone simulator, 15/11).
      if (
        receiverPlaysItem &&
        where === "target" &&
        target.target?.kind === "cast"
      ) {
        if (!api || !user?.Id) return;
        // One remote opening at a time: a second press while it opens would be refused natively and reported.
        const run = beginStarting(currentPlayChoice(), false);
        const deps = {
          api,
          userId: user.Id,
          store,
          t,
          // The route the music mini player opens.
          openMusicPlayer: () => router.push("/(auth)/now-playing"),
        };
        const remote = target.target;
        // Another film in its picture in picture window is still the player native presents: the remote would be
        // refused over it.
        closePictureInPicture()
          .then(() => openRemotePlayer(deps, remote))
          .catch((error) => {
            logAndCaptureError("The remote player failed to open", error);
          })
          .finally(() => endStarting(run));
        return;
      }

      // The film of the picture in picture window is already playing: loaded again, it would start over from the
      // position this page has.
      if (where === "here" && returnToPlayer(item.Id)) {
        dropReceiverPress();
        return;
      }

      // Same prompt the TV item page shows: an in-progress item asks whether
      // to resume or restart instead of silently resuming. Users can turn the
      // prompt off in settings, in which case playback resumes right away.
      const progressTicks = item.UserData?.PlaybackPositionTicks ?? 0;
      if (progressTicks > 0 && !settings.showResumeDialog) {
        void startPlayback(progressTicks, longPress);
        return;
      }
      if (progressTicks > 0) {
        Alert.alert(
          t("item_card.resume_playback"),
          t("item_card.resume_playback_description"),
          [
            {
              text: t("common.cancel"),
              style: "cancel",
            },
            {
              text: t("item_card.play_from_start"),
              onPress: () => void startPlayback(0, longPress),
            },
            {
              text: t("item_card.continue_from", {
                time: formatDuration(progressTicks),
              }),
              onPress: () => void startPlayback(progressTicks, longPress),
              isPreferred: true,
            },
          ],
        );
        return;
      }

      void startPlayback(0, longPress);
    },
    [
      item,
      lightHapticFeedback,
      receiverPlaysItem,
      target,
      isOffline,
      returnToPlayer,
      closePictureInPicture,
      dropReceiverPress,
      startPlayback,
      t,
      settings.showResumeDialog,
      api,
      user,
      store,
      router,
      beginStarting,
      endStarting,
    ],
  );

  const onPress = useCallback(() => play(false), [play]);

  const destination = resolvePlay({
    target,
    offline: isOffline,
    longPress: false,
  });

  // With a target the long press offers this device; without one there is
  // nothing else to offer.
  const onLongPress = useCallback(() => {
    if (destination.where === "here") return;
    showActionSheetWithOptions(
      {
        options: [t("player.play_here"), t("common.cancel")],
        cancelButtonIndex: 1,
      },
      (selectedIndex) => {
        if (selectedIndex === 0) play(true);
      },
    );
  }, [destination.where, showActionSheetWithOptions, play, t]);

  const targetLabel =
    destination.where === "target"
      ? t("player.play_on", { name: destination.name })
      : destination.where === "waitForTarget"
        ? t("player.connecting_to", { name: destination.name })
        : null;
  const downloadHere =
    destination.where === "here" && destination.reason === "download";

  const label = targetLabel ?? playLabel(t, item, { namesEpisode });

  // A send to the target stays open to a long press: Play here is the way out of a stuck one.
  const pressable = !!item && !disabled && (!starting || starting.toTarget);

  return (
    <View className='flex-1'>
      <TouchableOpacity
        disabled={!pressable}
        accessibilityState={{ disabled: !pressable, busy: !!starting }}
        style={starting ? { opacity: PLAY_STARTING_OPACITY } : undefined}
        accessibilityLabel={t("accessibility.play_button")}
        accessibilityHint={t("accessibility.play_hint")}
        // Where a press plays, for screen readers. Always a value: React Native Android clears the whole
        // content description, label included, once it turns undefined.
        accessibilityValue={{ text: label }}
        accessibilityActions={
          targetLabel
            ? [{ name: "longpress", label: t("player.play_here") }]
            : undefined
        }
        onAccessibilityAction={(event) => {
          if (event.nativeEvent.actionName === "longpress") onLongPress();
        }}
        onPress={onPress}
        // Without a target a held press is a press: a long press handler would take it and play nothing.
        onLongPress={destination.where === "here" ? undefined : onLongPress}
        className={"relative"}
      >
        <View
          style={{ backgroundColor: color }}
          className='absolute w-full h-full top-0 left-0 rounded-full overflow-hidden'
        >
          {starting && <StartingSweep />}
        </View>

        {/* Shrinks to the pill: a receiver's name can be long, and the glyphs stay beside it. */}
        <View
          className='flex flex-row items-center justify-center rounded-full h-12 w-full px-4'
          style={{ gap: 8 }}
        >
          <Ionicons name='play' size={18} color={BRAND_INK} />
          <Text
            numberOfLines={1}
            style={{
              color: BRAND_INK,
              fontSize: 16,
              fontWeight: "600",
              flexShrink: 1,
            }}
          >
            {label}
          </Text>
          {targetLabel && (
            <View testID='play-button-cast'>
              <Feather name='cast' size={20} color={BRAND_INK} />
            </View>
          )}
          {/* In a group a play here is for everyone in it. Downloads stay
              solo, and a press for a target leaves the group alone, so
              both keep the plain button. */}
          {inSyncPlayGroup && !isOffline && !targetLabel && (
            <View testID='play-button-syncplay'>
              <Ionicons name='people' size={20} color={BRAND_INK} />
            </View>
          )}
        </View>
      </TouchableOpacity>
      {downloadHere && (
        <Text className='text-xs text-neutral-400 text-center mt-1'>
          {t("player.download_plays_here")}
        </Text>
      )}
    </View>
  );
};
