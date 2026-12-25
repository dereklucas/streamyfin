/** The grey of the buttons beside and under Play. */
export const TITLE_BUTTON_BACKGROUND = "#262626";

/** What is left to watch, on the progress line under Play. */
export const TITLE_PROGRESS_TRACK = "#3a3a3a";

/** Height of the progress line under Play, in layout points. */
export const TITLE_PROGRESS_HEIGHT = 4;

/** Height of a title's logo on TV; a show's are wide, a film's stacked. */
export const TV_TITLE_LOGO_HEIGHT = { film: 150, show: 100 } as const;

/** The progress line under the buttons on TV, before scaling. */
export const TV_TITLE_PROGRESS_WIDTH = 600;
export const TV_TITLE_PROGRESS_HEIGHT = 6;

/** A card in the TV's "…" sheet, before scaling: its labels are sentences. */
export const TV_TITLE_MENU_CARD = { width: 260, height: 110 } as const;

/** The genres the line of facts names; the rest crowd out the year. */
export const TITLE_FACTS_GENRE_LIMIT = 2;

/** How much of the overview a phone shows before "Show more": four lines or so. */
export const TITLE_OVERVIEW_CHARACTER_LIMIT = 200;

/** The space between the actions and the overview beside them, in points. */
export const TITLE_COLUMN_GAP = 44;

/** A title's name where it has no logo, in points: [size, line height]. */
export const TITLE_NAME_SIZE = { phone: [34, 40], tablet: [48, 54] } as const;

/**
 * Room under an episode's still for its name, on two lines at most, and its
 * number, in points.
 */
export const EPISODE_CARD_FOOTER_HEIGHT = 62;
