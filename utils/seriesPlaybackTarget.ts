import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client";

const isSpecial = (episode: BaseItemDto) => episode.ParentIndexNumber === 0;

/**
 * Picks the episode a series-level Play action should target.
 *
 * Episodes must be supplied in playback order. A resumable episode wins,
 * followed by the first unplayed episode, then the first episode when the
 * series is complete. The specials, which sort first as season 0, come after
 * the seasons: a show does not start with them.
 */
export const getSeriesPlaybackTarget = (
  episodes: readonly BaseItemDto[],
): BaseItemDto | undefined => {
  const inOrder = [
    ...episodes.filter((episode) => !isSpecial(episode)),
    ...episodes.filter(isSpecial),
  ];
  return (
    inOrder.find(
      (episode) =>
        !episode.UserData?.Played &&
        (episode.UserData?.PlaybackPositionTicks ?? 0) > 0,
    ) ??
    inOrder.find((episode) => !episode.UserData?.Played) ??
    inOrder[0]
  );
};
