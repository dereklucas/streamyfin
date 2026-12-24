import appJson from "@/app.json";
import { APP_NAME } from "@/constants/App";
import en from "@/translations/en.json";

const strings = (node: unknown): string[] =>
  typeof node === "string"
    ? [node]
    : Object.values(node as Record<string, unknown>).flatMap(strings);

describe("the app's name", () => {
  it("is Cosmo, in the code and in what the system shows", () => {
    expect(APP_NAME).toBe("Cosmo");
    expect(appJson.expo.name).toBe(APP_NAME);
  });

  // An upstream merge brings new sentences that name the upstream app. Only
  // the server plugin is still called that.
  it("is the one the English catalogue and the permission prompts use", () => {
    const upstreamName = [
      ...strings(en),
      ...strings(appJson.expo.ios.infoPlist),
    ]
      .filter((text) => text.includes("Streamyfin"))
      .filter((text) => !text.includes("Streamyfin plugin"));
    expect(upstreamName).toEqual([]);
  });
});
