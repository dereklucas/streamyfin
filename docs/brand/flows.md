# Cosmo's user flows

Proposed, not decided. "Today" was read from the code, on iPhone with the
default settings. Taps count from Home until the video starts; typing and
scrolling are not counted.

## Rules

1. **Started? A tap plays it.** In progress, or next in line.
2. **New? A tap opens it.** One Play button, always in the same place.
3. **Hold for the rest.** Name and date, open its page, start over, mark
   watched, download.
4. **Don't ask, do**, where the answer is nearly always the same.

## Flows

| | Today | Proposed |
| --- | --- | --- |
| Keep watching | 2 taps: the card opens the item page, then Play | 1 tap: the card plays |
| Watch the next one | A 10 second countdown; closing the player lands on the episode first opened | Lands on the episode reached |
| Start a new show | 3 taps: the Show page has no Play on phone and iPad (the TV page has) | 2 taps: Play names its episode, from `getSeriesPlaybackTarget` |
| Find something to watch | A page opened and closed per idea; file details before the story; the trailer an unlabelled icon that leaves the app; Seerr's titles in another tab | Ideas on the Search tab, long press to peek, one page to decide on. See below |
| Find something specific | 4 taps | The same; one fewer for something in progress |
| Ask for something missing | "No results", with Discover a tab away and unmentioned | The same search shows what Seerr can request |
| Take it offline | No connection shows a message with a button to Downloads; Play asks "downloaded file or stream?" each time | Opens on Downloads; Play uses the download |
| Put it on the TV | Play names the receiver and goes there | The same, and a card that plays has to name it too |

Downloads is reached from Home's corner only; it should be in More too.

## Finding something to watch

**Ideas**, on the Search tab, in this order: the watchlist; "Because you
watched", from Jellyfin's similar items; "For you", from Streamystats or else
Jellyfin's suggestions; genres; what is popular, from Seerr, each title marked
Play or Request.

**One page to decide on**, the same for a title the library lacks, where
Request takes Play's place. In order: logo; age rating and scores; year, length
and genre; Play or Request; Trailer and Watchlist; overview; seasons and
episodes for a show; similar titles; cast; file details. Seerr has no logo and
no awards, so a title the library lacks shows its name in Fredoka and no award.
The sizes stay the app's own: a film keeps its tall artwork on a phone, a tablet
keeps the header of `utils/tabletLayout.ts`, and on TV focus stays white, so the
title's color only marks progress there.

**One search.** The library's results come first, then a "Not in your library"
row from Seerr without the titles already owned. When nothing is owned that row
is the result, in place of "No results". Without Seerr, search stays as it is.

**Trailers** open in a browser sheet over the app (`expo-web-browser`, already
a dependency) from `RemoteTrailers`; a local trailer (`LocalTrailerCount`,
`getLocalTrailers`) plays in the app's player.

**Letterboxd** is left out. It has no API for this: its [API page](https://letterboxd.com/api-beta/)
excludes recommendation, private and personal projects. The app does not scrape
it either. What would be left: a link by TMDB id (`letterboxd.com/tmdb/<id>`, which is
undocumented and misses some films), and server plugins that bring a watchlist
in as a Jellyfin playlist and the diary in as watched films.

## Open questions

1. Does tapping something started play it at once? Its page then needs an entry
   in the long-press menu, which has none for a film or an episode today.
2. Does a downloaded item always play the download?
3. Does the app open on Downloads without a connection?
4. Do ideas live on the Search tab, with Seerr's Discover tab folded in?
5. What does Watchlist save to? A Jellyfin playlist needs no add-on; today's
   watchlists need Streamystats.
