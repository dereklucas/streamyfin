import type { TFunction } from "i18next";
import { Alert } from "react-native";
import { formatDuration } from "@/utils/time";

/**
 * Asks whether to go on from `positionTicks` or start over, for those who left
 * the question on in the settings. Cancelling starts nothing.
 */
export const askWhereToStart = (
  t: TFunction,
  positionTicks: number,
  start: (positionTicks: number) => void,
) =>
  Alert.alert(
    t("item_card.resume_playback"),
    t("item_card.resume_playback_description"),
    [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("item_card.play_from_start"), onPress: () => start(0) },
      {
        text: t("item_card.continue_from", {
          time: formatDuration(positionTicks),
        }),
        onPress: () => start(positionTicks),
        isPreferred: true,
      },
    ],
  );
