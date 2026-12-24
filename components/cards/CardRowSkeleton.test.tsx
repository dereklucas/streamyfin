import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { TABLET_CARD_SCALE } from "@/constants/Tablet";
import { CARD_LAYOUTS, type CardKind, cardRowHeight } from "./CardData";
import { CardRowSkeleton } from "./CardRowSkeleton";

const mockWindow = { width: 390, height: 844, scale: 2, fontScale: 1 };
jest.mock("react-native/Libraries/Utilities/useWindowDimensions", () => ({
  __esModule: true,
  default: () => mockWindow,
}));

const tabletCardWidth = (kind: CardKind) =>
  Math.round(CARD_LAYOUTS[kind].cardWidth * TABLET_CARD_SCALE);

const rootStyle = () =>
  StyleSheet.flatten(screen.getByTestId("card-row-skeleton").props.style);

describe("CardRowSkeleton", () => {
  // The loaded row reserves its cards' height plus the footer; the skeleton
  // reserved the artwork alone, so rows with text below the art grew.
  test("takes the height the loaded row takes, footer included", async () => {
    await render(<CardRowSkeleton kind='wide' footerHeight={40} />);

    expect(rootStyle().height).toBe(cardRowHeight(CARD_LAYOUTS.wide) + 40);
  });

  // Three cards left most of an iPad row empty until the row loaded.
  test("fills the window's width with cards", async () => {
    mockWindow.width = 1366;
    await render(<CardRowSkeleton kind='portrait' />);

    const { spacing, contentInset } = CARD_LAYOUTS.portrait;
    const visible = Math.ceil(
      (1366 - contentInset) / (tabletCardWidth("portrait") + spacing),
    );
    expect(screen.getAllByTestId("card-skeleton")).toHaveLength(visible);
    mockWindow.width = 390;
  });

  // At the phone's size, a row's posters were smaller than a grid's on an iPad.
  test("draws larger cards on a tablet, and a row tall enough for them", async () => {
    mockWindow.width = 1366;
    await render(<CardRowSkeleton kind='portrait' />);

    const [card] = screen.getAllByTestId("card-skeleton");
    const width = tabletCardWidth("portrait");
    expect(StyleSheet.flatten(card.props.style).width).toBe(width);
    expect(rootStyle().height).toBe(
      cardRowHeight({ ...CARD_LAYOUTS.portrait, cardWidth: width }),
    );
    mockWindow.width = 390;
  });

  test("keeps the phone's cards on a phone held sideways", async () => {
    mockWindow.width = 844;
    mockWindow.height = 390;
    await render(<CardRowSkeleton kind='portrait' />);

    const [card] = screen.getAllByTestId("card-skeleton");
    expect(StyleSheet.flatten(card.props.style).width).toBe(
      CARD_LAYOUTS.portrait.cardWidth,
    );
    mockWindow.width = 390;
    mockWindow.height = 844;
  });
});
