import * as SplashScreen from "expo-splash-screen";
import { atom } from "jotai";
import { store } from "@/utils/store";

/**
 * Flips to `true` once startup auth routing settles (or an error boundary
 * catches a startup crash). `LaunchCover` opens on it on a phone or tablet, and
 * `TVLaunchCover` leaves on it on Android TV.
 */
export const launchReadyAtom = atom(false);

export function releaseLaunchScreen(): void {
  store.set(launchReadyAtom, true);
  SplashScreen.hideAsync().catch(() => {});
}
