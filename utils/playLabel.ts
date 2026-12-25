import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import type { TFunction } from "i18next";
import { episodeCode } from "@/utils/episodeLabel";
import { runtimeTicksToMinutes } from "@/utils/time";

/**
 * What Play does, in words: "Play", "Resume, 1h 44m left". On a show's page it
 * names the episode it plays: "Resume S7:E5, 9m left".
 */
export const playLabel = (
  t: TFunction,
  item: Pick<
    BaseItemDto,
    "RunTimeTicks" | "UserData" | "ParentIndexNumber" | "IndexNumber"
  >,
  { namesEpisode = false }: { namesEpisode?: boolean } = {},
): string => {
  const episode = namesEpisode ? episodeCode(item, ":") : "";
  const position = item.UserData?.PlaybackPositionTicks ?? 0;
  if (position <= 0) {
    return episode
      ? t("item_card.play_label.play_episode", { episode })
      : t("common.play");
  }
  const left = (item.RunTimeTicks ?? 0) - position;
  if (left <= 0) {
    return episode
      ? t("item_card.play_label.resume_episode", { episode })
      : t("item_card.play_label.resume");
  }
  const time = runtimeTicksToMinutes(left);
  return episode
    ? t("item_card.play_label.resume_episode_left", { episode, time })
    : t("item_card.play_label.resume_left", { time });
};
