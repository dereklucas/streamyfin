import type { TFunction } from "i18next";
import { JELLYFIN_TICKS_PER_SECOND } from "@/constants/Jellyfin";
import { playLabel } from "./playLabel";

const t = ((key: string, values?: object) =>
  `${key}${values ? JSON.stringify(values) : ""}`) as unknown as TFunction;
const minutes = (n: number) => n * 60 * JELLYFIN_TICKS_PER_SECOND;
const item = (
  position: number,
  RunTimeTicks: number | null = minutes(166),
) => ({
  RunTimeTicks,
  ParentIndexNumber: 7,
  IndexNumber: 5,
  UserData: { Key: "k", PlaybackPositionTicks: position },
});

test("an untouched film just plays", () => {
  expect(playLabel(t, item(0))).toBe("common.play");
});

test("a started film says what is left", () => {
  expect(playLabel(t, item(minutes(62)))).toBe(
    'item_card.play_label.resume_left{"time":"1h 44m"}',
  );
});

test("a show's Play names its episode", () => {
  expect(playLabel(t, item(0), { namesEpisode: true })).toBe(
    'item_card.play_label.play_episode{"episode":"S7:E5"}',
  );
  expect(playLabel(t, item(minutes(157)), { namesEpisode: true })).toBe(
    'item_card.play_label.resume_episode_left{"episode":"S7:E5","time":"9m"}',
  );
});

test("a runtime the server does not know leaves the time out", () => {
  expect(playLabel(t, item(minutes(5), null))).toBe(
    "item_card.play_label.resume",
  );
});
