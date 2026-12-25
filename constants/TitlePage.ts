/** The grey of the buttons beside and under Play. */
export const TITLE_BUTTON_BACKGROUND = "#262626";

/** What is left to watch, on the progress line under Play. */
export const TITLE_PROGRESS_TRACK = "#3a3a3a";

/** Height of the progress line under Play, in layout points. */
export const TITLE_PROGRESS_HEIGHT = 4;

/** The genres the line of facts names; the rest crowd out the year. */
export const TITLE_FACTS_GENRE_LIMIT = 2;

/** The space between the actions and the overview beside them, in points. */
export const TITLE_COLUMN_GAP = 44;

/** A title's name where it has no logo, in points: [size, line height]. */
export const TITLE_NAME_SIZE = { phone: [34, 40], tablet: [48, 54] } as const;

/**
 * Room under an episode's still for its name, on two lines at most, and its
 * number, in points.
 */
export const EPISODE_CARD_FOOTER_HEIGHT = 62;
