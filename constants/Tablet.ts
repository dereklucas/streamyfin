/**
 * The window's short side, in layout points, from which a page lays itself out
 * for a tablet. The short side and not the width: a phone in landscape is wide
 * and has no height to spare.
 */
export const TABLET_MIN_SHORT_SIDE = 600;

/** The shape of a detail page's artwork on a tablet: a backdrop, whole. */
export const TABLET_HEADER_ASPECT_RATIO = 16 / 9;

/**
 * The most of the window that artwork takes on a tablet. In landscape a whole
 * backdrop would leave the title and the Play button under the fold.
 */
export const TABLET_HEADER_MAX_HEIGHT_RATIO = 0.55;

/**
 * The widest a paragraph runs on a tablet, in points. Past about 90 characters
 * the eye loses the start of the next line.
 */
export const TABLET_TEXT_MAX_WIDTH = 720;

/** The widest a detail page's Play row gets on a tablet, in points. */
export const TABLET_PLAY_ROW_MAX_WIDTH = 420;

/** How much of an overview shows before "Show more" on a tablet. */
export const TABLET_OVERVIEW_CHARACTER_LIMIT = 600;

/**
 * How much larger than on a phone the cards of a horizontal row are on a
 * tablet. At the phone's size a 13" iPad drew eleven small posters to a row,
 * each smaller than the same poster in a grid.
 */
export const TABLET_CARD_SCALE = 1.4;

/** How much larger the text on a card is on a tablet. */
export const TABLET_CARD_TEXT_SCALE = 1.15;

/**
 * The widest a page of settings or a menu runs on a tablet, in points, its own
 * padding included.
 */
export const TABLET_FORM_MAX_WIDTH = 720;

/** The widest the sign-in form runs on a tablet, in points. */
export const TABLET_LOGIN_MAX_WIDTH = 480;

/** How wide a library's tile is on a tablet at the least, in points. */
export const TABLET_LIBRARY_TILE_MIN_WIDTH = 300;

/** The space between two library tiles on a tablet, in points. */
export const TABLET_LIBRARY_TILE_GAP = 20;

/**
 * The widest a card of the home hero gets on a tablet, in points. Across a
 * whole iPad a card in the backdrop's shape took most of the screen's height.
 */
export const TABLET_HERO_MAX_WIDTH = 800;

/** The most of the window's height a card of the home hero takes on a tablet. */
export const TABLET_HERO_MAX_HEIGHT_RATIO = 0.45;
