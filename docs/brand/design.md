# Cosmo's design

Cosmo is the accompanist: the film or show is the star, the app plays along.

## Decided

- **Logo.** The full dress mark (hat, face as a play button, bow tie) with
  "cosmo" in Fredoka SemiBold. Sources are the SVGs in this folder.
- **Titles.** A title's own logo replaces its name; without one, the name in
  Fredoka. The name stays the logo's accessibility label. An episode keeps its
  name as text under the show's logo.
- **Headings** in Fredoka, **everything else** in Rubik, the main action
  included.
- **Languages.** A text the font cannot write falls back to the system font as
  a whole, never letter by letter. This is decided per text, not only from the
  app's language: a library holds titles in other scripts.

  | Font | Writes | Falls back for |
  | --- | --- | --- |
  | Fredoka | Western European, Hebrew | Polish, Czech, Turkish, Romanian, Hungarian, Esperanto, Vietnamese, Cyrillic, Greek, Arabic, Thai, Chinese, Japanese, Korean |
  | Rubik | All Latin but Vietnamese, Cyrillic, Hebrew, Arabic | Vietnamese, Greek, Thai, Chinese, Japanese, Korean |

## Proposed

- **Colour.** Play and progress take the title's colour on that title's pages;
  marigold (`#F6B72B`) is the app's own: the current tab, ticks, links,
  switches, and buttons that belong to no title.
  - The colour is the artwork's most vivid one, lightened until dark text on it
    reads at 4.5:1.
  - An episode uses its show's colour, so a season stays the same.
  - Black and white artwork has no colour to take: use marigold.

## Screens

Ordered by how often they are likely to be seen. This is a judgement, not a
measurement: the app records no usage.

| | Screen | Its one job | What to polish |
| --- | --- | --- | --- |
| 1 | Home | Resume in one tap | Continue Watching appears as the hero and as a row; the badge dots |
| 2 | Player | Stay out of the way | The scrubber's colour; the same menus on all devices |
| 3 | Episode | Play the next one | Play says only a length; technical details sit above the overview |
| 4 | Show | Find the right episode | The name appears twice; "No items to display"; which season it opens on |
| 5 | Film | Decide, then play | The same header as Show |
| 6 | Search | Find it in a few letters | Results against the empty state |
| 7 | Library and its grid | Browse and filter | Filters; no-logo posters |
| 8 | Downloads | Ready for the plane | Reached only from Home; no logos offline |
| 9 | Seerr page | Ask for what is missing | Match Show and Film |
| 10 | Favorites, watchlists, collections | Come back to a list | One shared grid |
| 11 | Music, now playing, audiobooks | Keep listening | Same colour rule, from the cover |
| 12 | More, settings, sign in | Set up once | Marigold switches, the logo at sign in |
| 13 | Live TV, people, sessions | Look something up | Inherit the rest |

Each on iPhone, iPad (11" and 13", portrait and landscape), and Apple TV where
it exists. The TV keeps white focus: colour never marks focus there.

## The story

1. **Curtain up.** Open the app; what you were watching is right there.
2. **Pick something.** Home, Search and Library, all artwork, little chrome.
3. **The star's entrance.** The title's logo, its colour, one clear Play.
4. **The show.** The player; the app disappears.
5. **Encore.** The next episode, or back Home with your place kept.

Order of work: 3 first (Show, Film and Episode share a header), then 1, 2, 5
and 4, then the rest inherits.
