import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { TVTrailerButton } from "./TVTrailerButton";

jest.mock("@/providers/JellyfinProvider", () =>
  jest.requireActual("@/test-utils/realSessionAtoms"),
);

const mockPlayTrailer = jest.fn(async () => {});
const mockTrailer = { hasTrailer: true, playTrailer: mockPlayTrailer };
jest.mock("@/hooks/useTrailer", () => ({
  useTrailer: () => mockTrailer,
}));

const MOVIE = { Id: "m1", Type: "Movie" } as BaseItemDto;

describe("TVTrailerButton", () => {
  beforeEach(() => {
    mockTrailer.hasTrailer = true;
  });

  test("plays the trailer when pressed", async () => {
    await render(<TVTrailerButton item={MOVIE} />);

    fireEvent.press(screen.getByTestId("tv-trailer-button"));

    expect(mockPlayTrailer).toHaveBeenCalledTimes(1);
  });

  // No dead button in the row: an item without a trailer shows none.
  test("is not there when the item has no trailer", async () => {
    mockTrailer.hasTrailer = false;
    await render(<TVTrailerButton item={MOVIE} />);

    expect(screen.queryByTestId("tv-trailer-button")).toBeNull();
  });
});
