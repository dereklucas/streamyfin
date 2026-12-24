import { fireEvent, render, screen } from "@testing-library/react-native";
import { UserInfo } from "./UserInfo";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock("@expo/vector-icons", () => ({ Ionicons: () => null }));
jest.mock("@/providers/JellyfinProvider", () => {
  const { atom } = jest.requireActual("jotai");
  return {
    apiAtom: atom({ basePath: "http://server", accessToken: "secret-token" }),
    userAtom: atom({ Name: "Someone" }),
  };
});
jest.mock("@/utils/version", () => ({
  getVersionInfo: () => ({ display: "1.0.0" }),
}));

test("the access token shows only after a tap, and hides on the next", async () => {
  await render(<UserInfo />);
  expect(screen.queryByText("secret-token")).toBeNull();

  await fireEvent.press(screen.getByText("home.settings.user_info.token"));
  expect(screen.getByText("secret-token")).toBeOnTheScreen();

  await fireEvent.press(screen.getByText("home.settings.user_info.token"));
  expect(screen.queryByText("secret-token")).toBeNull();
});
