import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { useMemo } from "react";
import { View } from "react-native";
import type { SelectedOptions } from "@/components/ItemContent";
import { PlayButton } from "@/components/PlayButton";
import { TITLE_BUTTON_BACKGROUND } from "@/constants/TitlePage";
import { useCompleteItemHandoff } from "@/hooks/useCompleteItemHandoff";
import useDefaultPlaySettings from "@/hooks/useDefaultPlaySettings";
import { useOfflineMode } from "@/providers/OfflineModeProvider";
import { useSettings } from "@/utils/atoms/settings";
import { SUBTITLES_OFF } from "@/utils/subtitles/subtitleIndex";

interface Props {
  episode?: BaseItemDto;
  /** Whether `episode` is known. */
  isSettled: boolean;
  color: string;
}

const EpisodePlayButton: React.FC<{ episode: BaseItemDto; color: string }> = ({
  episode,
  color,
}) => {
  const isOffline = useOfflineMode();
  const { settings } = useSettings();
  const defaults = useDefaultPlaySettings(episode, settings);
  const { handoffItem, loadCompleteItem } = useCompleteItemHandoff(
    episode,
    null,
    null,
    isOffline,
  );
  const selectedOptions = useMemo<SelectedOptions>(
    () => ({
      bitrate: defaults.defaultBitrate,
      mediaSource: defaults.defaultMediaSource ?? undefined,
      audioIndex: defaults.defaultAudioIndex,
      subtitleIndex: defaults.defaultSubtitleIndex ?? SUBTITLES_OFF,
    }),
    [defaults],
  );
  return (
    <PlayButton
      item={handoffItem ?? episode}
      selectedOptions={selectedOptions}
      loadCompleteItem={loadCompleteItem}
      color={color}
      namesEpisode
    />
  );
};

/** Play on a show's page: the episode that is next, with the default tracks. */
export const ShowPlayButton: React.FC<Props> = ({
  episode,
  isSettled,
  color,
}) => {
  if (episode) return <EpisodePlayButton episode={episode} color={color} />;
  // A show with nothing to play has no button; until that is known, its place
  // is held so the page does not move.
  if (isSettled) return null;
  return (
    <View
      testID='show-play-loading'
      className='flex-1 h-12 rounded-full'
      style={{ backgroundColor: TITLE_BUTTON_BACKGROUND, opacity: 0.5 }}
    />
  );
};
