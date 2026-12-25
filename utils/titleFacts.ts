import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import type { TFunction } from "i18next";
import { TITLE_FACTS_GENRE_LIMIT } from "@/constants/TitlePage";
import { runtimeTicksToMinutes } from "@/utils/time";

const yearOf = (date: string | null | undefined): string => {
  if (!date) return "";
  const year = new Date(date).getFullYear();
  return Number.isFinite(year) ? String(year) : "";
};

/** "2005 to 2013", or the one year there is to name. */
export const yearsLabel = (t: TFunction, item: BaseItemDto): string => {
  const start = yearOf(item.StartDate) || String(item.ProductionYear ?? "");
  if (item.Type !== "Series") return String(item.ProductionYear ?? start);
  const end = yearOf(item.EndDate);
  if (start && end && start !== end) {
    return t("item_card.facts.years", { start, end });
  }
  return start || end;
};

/** The seasons a show has, its specials not counted. */
export const seasonCount = (episodes: readonly BaseItemDto[]): number =>
  new Set(
    episodes
      .map((episode) => episode.ParentIndexNumber)
      .filter((season) => typeof season === "number" && season > 0),
  ).size;

/**
 * The line of facts under a title: "2024, 2h 46m, Science Fiction, Adventure",
 * or "2005 to 2013, 9 seasons, Comedy" for a show. Whatever is unknown is left
 * out.
 */
export const titleFacts = (
  t: TFunction,
  item: BaseItemDto,
  episodes: readonly BaseItemDto[] = [],
): string => {
  const isSeries = item.Type === "Series";
  const seasons = isSeries ? seasonCount(episodes) : 0;
  const length = isSeries
    ? seasons > 0 && t("item_card.facts.season_count", { count: seasons })
    : item.RunTimeTicks && runtimeTicksToMinutes(item.RunTimeTicks);
  return [
    yearsLabel(t, item),
    length,
    ...(item.Genres ?? []).slice(0, TITLE_FACTS_GENRE_LIMIT),
  ]
    .filter(Boolean)
    .join(", ");
};
