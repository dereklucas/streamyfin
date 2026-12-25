import { existsSync } from "node:fs";
import { join } from "node:path";
import appConfig from "@/app.json";
import { BRAND_FONTS } from "@/constants/Fonts";
import { brandFontStyle } from "./brandFont";

test.each([
  ["Amélie", "Fredoka-SemiBold", "Rubik-Regular"],
  ["Žižek! 28 Days Later…", "Fredoka-SemiBold", "Rubik-Regular"],
  ["Příběh", null, "Rubik-Regular"],
  ["Солярис", null, "Rubik-Regular"],
  ["Tiếng Việt", null, null],
  ["Κυνόδοντας", null, null],
  ["千と千尋の神隠し", null, null],
  ["기생충", null, null],
  ["Party 🎉 2 × 4", "Fredoka-SemiBold", "Rubik-Regular"],
])("%s is drawn whole in one font", (text, heading, body) => {
  expect(brandFontStyle(text, "heading")?.fontFamily ?? null).toBe(heading);
  expect(brandFontStyle(text, "body")?.fontFamily ?? null).toBe(body);
});

test("the face carries the weight", () => {
  expect(brandFontStyle("a", "body", "600")).toEqual({
    fontFamily: "Rubik-SemiBold",
    fontWeight: "normal",
  });
  expect(brandFontStyle("a", "body", "bold")?.fontFamily).toBe("Rubik-Bold");
});

// A name that differs from its file draws the system font, with no error.
test("app.json embeds a file of the same name for every font", () => {
  const plugin = appConfig.expo.plugins.find(
    (entry) => Array.isArray(entry) && entry[0] === "expo-font",
  ) as [string, { fonts: string[] }];
  for (const name of Object.values(BRAND_FONTS)) {
    const path = `./assets/fonts/brand/${name}.ttf`;
    expect(plugin[1].fonts).toContain(path);
    expect(existsSync(join(process.cwd(), path))).toBe(true);
  }
});
