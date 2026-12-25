import type { TFunction } from "i18next";
import { JELLYFIN_TICKS_PER_SECOND } from "@/constants/Jellyfin";
import { titleFacts } from "./titleFacts";

const t = ((key: string, values: object) =>
  `${key}${JSON.stringify(values)}`) as unknown as TFunction;

test("a film: year, length and two genres", () => {
  expect(
    titleFacts(t, {
      Type: "Movie",
      ProductionYear: 2024,
      RunTimeTicks: 166 * 60 * JELLYFIN_TICKS_PER_SECOND,
      Genres: ["Science Fiction", "Adventure", "Drama"],
    }),
  ).toBe("2024, 2h 46m, Science Fiction, Adventure");
});

test("a show: its years and its seasons, specials not counted", () => {
  const episodes = [0, 1, 1, 2].map((ParentIndexNumber) => ({
    ParentIndexNumber,
  }));
  expect(
    titleFacts(
      t,
      {
        Type: "Series",
        ProductionYear: 2005,
        EndDate: "2013-05-16T00:00:00.0000000Z",
        Genres: ["Comedy"],
      },
      episodes,
    ),
  ).toBe(
    'item_card.facts.years{"start":"2005","end":"2013"}, item_card.facts.season_count{"count":2}, Comedy',
  );
});

test("what is unknown is left out", () => {
  expect(titleFacts(t, { Type: "Movie" })).toBe("");
});
