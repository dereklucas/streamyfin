import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { act, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { TitleLogo } from "./TitleLogo";
import { TitleStyle } from "./TitleStyle";

jest.mock(
  "@/components/common/ServerImage",
  () => jest.requireActual("@/test-utils/serverImage").serverImageModule,
);
jest.mock(
  "@/providers/JellyfinProvider",
  () =>
    jest.requireActual("@/test-utils/jellyfinProvider").jellyfinProviderModule,
);
let mockOffline = false;
jest.mock("@/providers/OfflineModeProvider", () => ({
  useOfflineMode: () => mockOffline,
}));

const renderLogo = (item: BaseItemDto) =>
  render(
    <TitleStyle accent='#ff0000'>
      <TitleLogo item={item} />
    </TitleStyle>,
  );
const withLogo: BaseItemDto = {
  Id: "movie-1",
  Name: "The Movie",
  Type: "Movie",
  ImageTags: { Logo: "logo-tag" },
};

beforeEach(() => {
  mockOffline = false;
});

test("the logo stands for the name, and reads as it", async () => {
  await renderLogo(withLogo);
  expect(screen.getByLabelText("The Movie")).toBeTruthy();
  expect(screen.queryByText("The Movie")).toBeNull();
});

test("a title without a logo shows its name in Cosmo's font", async () => {
  await renderLogo({ ...withLogo, ImageTags: {} });
  const name = screen.getByText("The Movie");
  expect(StyleSheet.flatten(name.props.style).fontFamily).toBe(
    "Fredoka-SemiBold",
  );
});

test("a logo that does not load gives way to the name", async () => {
  await renderLogo(withLogo);
  await act(async () => screen.getByLabelText("The Movie").props.onError());
  expect(screen.getByText("The Movie")).toBeTruthy();
});

test("offline, where no logo loads, the name shows", async () => {
  mockOffline = true;
  await renderLogo(withLogo);
  expect(screen.getByText("The Movie")).toBeTruthy();
});

test("an episode goes by its show", async () => {
  await renderLogo({
    Id: "e1",
    Type: "Episode",
    Name: "Pilot",
    SeriesName: "A Show",
  });
  expect(screen.getByText("A Show")).toBeTruthy();
});
