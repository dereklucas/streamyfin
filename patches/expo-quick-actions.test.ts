import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import * as QuickActions from "expo-quick-actions";

// Pins patches/expo-quick-actions@6.0.2.patch. The package's podspec claims
// tvOS, but its Swift uses UIApplicationShortcutItem, which tvOS doesn't have:
// CocoaPods compiled it into the Apple TV app and that build failed. Without
// the claim, Expo's autolinking leaves the pod out of the Apple TV app.
test("the podspec doesn't claim tvOS", () => {
  const podspec = readFileSync(
    join(
      dirname(require.resolve("expo-quick-actions/package.json")),
      "ios/ExpoQuickActions.podspec",
    ),
    "utf8",
  );
  expect(podspec).toMatch(/:ios\b/);
  expect(podspec).not.toMatch(/tvos/);
});

// components/HomeScreenQuickActions.tsx is mounted on Apple TV as well, where
// the native module is now missing, as it is here.
test("the JS copes without the native module", async () => {
  await expect(QuickActions.isSupported()).resolves.toBe(false);
  await expect(QuickActions.setItems([])).resolves.toBeUndefined();
  expect(() => QuickActions.addListener(() => {}).remove()).not.toThrow();
});
