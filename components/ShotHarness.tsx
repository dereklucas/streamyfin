// Screenshot bench only (branch claude/ux-shots): never merged. Does what the
// host's driver asks over http, since neither simulator can be driven by touch
// from a CI shell.

import { router } from "expo-router";
import { useAtomValue } from "jotai";
import { useEffect, useRef } from "react";
import { Dimensions, Platform, StyleSheet, View } from "react-native";
import * as ScreenOrientation from "@/packages/expo-screen-orientation";
import { apiAtom, useJellyfin, userAtom } from "@/providers/JellyfinProvider";
import { useSettings } from "@/utils/atoms/settings";
import { storage } from "@/utils/mmkv";

storage.set("hasShownIntro", true);

// biome-ignore lint/plugin/no-dimensions-window-in-ui: read when a command runs, never while rendering
const currentWindow = () => Dimensions.get("window");

const HOST = "http://127.0.0.1:9911";

export function ShotHarness() {
  const jf = useJellyfin();
  const { updateSettings } = useSettings();
  const user = useAtomValue(userAtom);
  const api = useAtomValue(apiAtom);
  const live = useRef<any>({});
  live.current = { jf, updateSettings, user, api };
  const viewRef = useRef<any>(null);

  useEffect(() => {
    let stop = false;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const hosts = () => {
      const start = viewRef.current?.__internalInstanceHandle;
      let root = start;
      while (root?.return) root = root.return;
      const out: any[] = [];
      const walk = (f: any) => {
        for (let n = f; n; n = n.sibling) {
          out.push(n);
          if (n.child) walk(n.child);
        }
      };
      walk(root);
      return out;
    };
    const text = (f: any): string => {
      let s = "";
      const walk = (n: any) => {
        for (; n; n = n.sibling) {
          if (n.tag === 6) s += n.memoizedProps;
          else if (typeof n.memoizedProps?.children === "string" && !n.child)
            s += n.memoizedProps.children;
          if (n.child) walk(n.child);
        }
      };
      if (f.child) walk(f.child);
      return s;
    };
    const measure = (pub: any) =>
      new Promise<number[]>((r) =>
        pub.measureInWindow((x: number, y: number, w: number, h: number) =>
          r([x, y, w, h]),
        ),
      );
    const run = async (c: any): Promise<any> => {
      const l = live.current;
      switch (c.type) {
        case "server":
          return l.jf.setServer({ address: c.url });
        case "login":
          return l.jf.login(c.user, c.password);
        case "state":
          return {
            user: l.user?.Name,
            api: l.api?.basePath,
            win: currentWindow(),
          };
        case "settings":
          return l.updateSettings(c.value);
        case "nav":
          return router.navigate(c.href);
        case "push":
          return router.push(c.href);
        case "replace":
          return router.replace(c.href);
        case "back":
          return router.canGoBack() ? router.back() : null;
        case "orient":
          if (Platform.isTV) return null;
          return ScreenOrientation.lockAsync(
            c.landscape
              ? ScreenOrientation.OrientationLock.LANDSCAPE_RIGHT
              : ScreenOrientation.OrientationLock.PORTRAIT_UP,
          );
        case "scroll": {
          const cmds =
            require("react-native/Libraries/Components/ScrollView/ScrollViewCommands").default;
          let n = 0;
          for (const f of hosts()) {
            if (
              f.type !== "RCTScrollView" &&
              f.type !== "AndroidHorizontalScrollView"
            )
              continue;
            const horizontal = Boolean(f.memoizedProps?.horizontal);
            if (horizontal !== Boolean(c.x)) continue;
            const pub = f.stateNode?.canonical?.publicInstance;
            if (!pub) continue;
            const [, y, w, h] = await measure(pub);
            if (!horizontal && (h < 400 || w < 300)) continue;
            if (y > currentWindow().height) continue;
            cmds.scrollTo(pub, c.x ?? 0, c.y ?? 0, false);
            n++;
          }
          return n;
        }
        case "press": {
          const found = hosts().filter(
            (f) =>
              typeof f.memoizedProps?.onPress === "function" &&
              typeof f.type !== "string" &&
              (f.memoizedProps.accessibilityLabel === c.label ||
                f.memoizedProps.testID === c.label ||
                text(f).trim() === c.label),
          );
          const f = found[c.index ?? found.length - 1];
          if (!f) return "not found";
          f.memoizedProps.onPress({
            nativeEvent: {},
            stopPropagation() {},
            preventDefault() {},
          });
          return found.length;
        }
        case "boxes": {
          // Every text and picture on screen with its box, so that sizes,
          // margins and overflow can be checked as numbers.
          const out: any[] = [];
          const win = currentWindow();
          for (const f of hosts()) {
            const isText = f.type === "RCTText";
            const isImage = typeof f.type === "string" && /image/i.test(f.type);
            if (!isText && !isImage) continue;
            const pub = f.stateNode?.canonical?.publicInstance;
            if (!pub) continue;
            const b = await measure(pub);
            if (b[1] + b[3] < 0 || b[1] > win.height || b[2] === 0) continue;
            if (b[0] > win.width || b[0] + b[2] < 0) continue;
            const style: any = StyleSheet.flatten(f.memoizedProps?.style);
            out.push([
              isText ? text(f).slice(0, 48) : "[image]",
              ...b.map((v) => Math.round(v)),
              isText ? Math.round(style?.fontSize ?? 14) : 0,
              f.memoizedProps?.numberOfLines ?? 0,
            ]);
          }
          return out;
        }
      }
    };
    (async () => {
      while (!stop) {
        try {
          const r = await fetch(`${HOST}/next`);
          const c = await r.json();
          if (c?.type) {
            let result: any;
            try {
              result = { ok: (await run(c)) ?? null };
            } catch (e) {
              result = { error: String(e) };
            }
            await fetch(`${HOST}/done`, {
              method: "POST",
              body: JSON.stringify(result),
            });
            continue;
          }
        } catch {}
        await wait(300);
      }
    })();
    return () => {
      stop = true;
    };
  }, []);

  return (
    <View ref={viewRef} style={{ width: 0, height: 0, position: "absolute" }} />
  );
}
