import appJson from "@/app.json";
import {
  LAUNCH_BACKGROUND_COLOR,
  LAUNCH_STILL_ASSET,
  LAUNCH_STILL_WIDTH,
} from "@/constants/Launch";

// The cover starts on the system's picture: a different size or colour there
// makes the logo jump as the app takes over.
it("shows the still the launch cover starts from", () => {
  const splash = appJson.expo.plugins.find(
    (plugin) => Array.isArray(plugin) && plugin[0] === "expo-splash-screen",
  );
  expect(splash?.[1]).toEqual({
    backgroundColor: LAUNCH_BACKGROUND_COLOR,
    image: LAUNCH_STILL_ASSET,
    imageWidth: LAUNCH_STILL_WIDTH,
  });
});
