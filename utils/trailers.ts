/** The video id in a YouTube link: watch?v=, youtu.be/, embed/ or shorts/. */
export const youtubeVideoId = (url: string): string | undefined => {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return undefined;
  }
  const host = parsed.hostname.replace(/^(www|m)\./, "");
  if (host === "youtu.be") return parsed.pathname.slice(1) || undefined;
  if (host !== "youtube.com") return undefined;
  const fromQuery = parsed.searchParams.get("v");
  if (fromQuery) return fromQuery;
  const match = /^\/(?:embed|shorts)\/([^/?#]+)/.exec(parsed.pathname);
  return match?.[1];
};

/**
 * The addresses to try, in order, to show a remote trailer. A phone opens the
 * link itself: iOS and Android hand a YouTube link to the YouTube app when it
 * is installed, and to the browser otherwise. A TV has no browser to fall back
 * on, so it asks the YouTube app directly: Android TV with YouTube's own
 * intent, then the link; Apple TV with youtube://watch/<id>, the one form the
 * tvOS app is reported to take (YouTube documents none).
 */
export const trailerUrlsToOpen = (
  url: string,
  { os, isTV }: { os: string; isTV: boolean },
): string[] => {
  const id = isTV ? youtubeVideoId(url) : undefined;
  if (!id) return [url];
  return os === "android"
    ? [`vnd.youtube:${id}`, url]
    : [`youtube://watch/${id}`];
};
