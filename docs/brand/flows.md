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
| Choose a film | 4 taps, a page opened and closed per film weighed up | 4 taps, long press peeks without leaving the grid |
| Find something specific | 4 taps | The same; one fewer for something in progress |
| Ask for something missing | "No results", with Discover a tab away and unmentioned | The same search shows what Seerr can request |
| Take it offline | No connection shows a message with a button to Downloads; Play asks "downloaded file or stream?" each time | Opens on Downloads; Play uses the download |
| Put it on the TV | Play names the receiver and goes there | The same, and a card that plays has to name it too |

Downloads is reached from Home's corner only; it should be in More too.

## Open questions

1. Does tapping something started play it at once? Its page then needs an entry
   in the long-press menu, which has none for a film or an episode today.
2. Does a downloaded item always play the download?
3. Does the app open on Downloads without a connection?
