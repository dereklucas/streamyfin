import { trailerUrlsToOpen, youtubeVideoId } from "@/utils/trailers";

describe("youtubeVideoId", () => {
  test.each([
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ"],
    ["http://youtube.com/watch?feature=share&v=dQw4w9WgXcQ"],
    ["https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=10"],
    ["https://youtu.be/dQw4w9WgXcQ"],
    ["https://www.youtube.com/embed/dQw4w9WgXcQ"],
    ["https://www.youtube.com/shorts/dQw4w9WgXcQ"],
  ])("finds the video in %s", (url) => {
    expect(youtubeVideoId(url)).toBe("dQw4w9WgXcQ");
  });

  test.each([
    ["https://vimeo.com/123456"],
    ["https://www.youtube.com/channel/abc"],
    ["not a url"],
  ])("finds none in %s", (url) => {
    expect(youtubeVideoId(url)).toBeUndefined();
  });
});

describe("trailerUrlsToOpen", () => {
  const youtube = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

  // A phone opens the web link, which iOS and Android hand to the YouTube
  // app when it is installed and to the browser otherwise.
  test("opens the link itself on a phone", () => {
    expect(trailerUrlsToOpen(youtube, { os: "ios", isTV: false })).toEqual([
      youtube,
    ]);
  });

  // tvOS has no browser to fall back on: the YouTube app is the only way.
  test("asks the YouTube app for the video on Apple TV", () => {
    expect(trailerUrlsToOpen(youtube, { os: "ios", isTV: true })).toEqual([
      "youtube://watch/dQw4w9WgXcQ",
    ]);
  });

  test("asks the YouTube app on Android TV, then the link", () => {
    expect(trailerUrlsToOpen(youtube, { os: "android", isTV: true })).toEqual([
      "vnd.youtube:dQw4w9WgXcQ",
      youtube,
    ]);
  });

  test("opens a link that is not YouTube as it is", () => {
    const vimeo = "https://vimeo.com/123456";
    expect(trailerUrlsToOpen(vimeo, { os: "ios", isTV: true })).toEqual([
      vimeo,
    ]);
  });
});
