import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderWithRoute } from "utils/test-utils";
import AtlasPage from "./Atlas";
import { SearchMap } from "components/atlas/SearchMap";

const baseLoaderDict = {
  atlas: { pixelSize: 5 },
  gridSquares: [],
  dataCollectionGroup: { experimentTypeName: "SPA" },
};
const baseLoader = () => baseLoaderDict;

vi.mock("components/atlas/SearchMap", async (importOriginal) => {
  const actual = await importOriginal<any>();
  return {
    ...actual,
    SearchMap: vi.fn(() => <p>Search Map</p>),
  };
});

describe("Atlas", () => {
  it("should render page", async () => {
    renderWithRoute(<AtlasPage />, baseLoader);

    await screen.findByText("Atlas");
  });

  it("should display message if grid square is null or invalid", async () => {
    renderWithRoute(<AtlasPage />, baseLoader, ["?gridSquare=InvalidNumber"]);

    await screen.findByText(/no grid square selected/i);
  });

  it("should update search params if grid square is clicked", async () => {
    const { router } = renderWithRoute(
      <AtlasPage />,
      () => ({
        ...baseLoaderDict,
        gridSquares: [{ x: 1, y: 1, height: 1, width: 1, angle: 90, gridSquareId: 1, image: "test/image.jpg" }],
      }),
      ["?gridSquare=InvalidNumber"],
    );

    fireEvent.click(await screen.findByTestId("square-0"));
    await waitFor(() => expect(router.state.location.search).toBe("?gridSquare=1"));
  });

  it("should be unchecked by default", async () => {
    renderWithRoute(<AtlasPage />, baseLoader);

    expect(await screen.findByLabelText("Hide uncollected grid squares")).not.toBeChecked();
  });

  it("should should update search params when checked", async () => {
    const { router } = renderWithRoute(<AtlasPage />, baseLoader, ["?hideSquares=true"]);

    const checkbox = await screen.findByLabelText("Hide uncollected grid squares");

    fireEvent.click(checkbox);
    await waitFor(() => expect(router.state.location.search).toBe("?hideSquares=true"));
    fireEvent.click(checkbox);
    await waitFor(() => expect(router.state.location.search).toBe("?hideSquares=false"));
  });

  it("should should update hideEmptySearchMaps search param if a tomography experiment is provided", async () => {
    const { router } = renderWithRoute(
      <AtlasPage />,
      () => ({
        ...baseLoaderDict,
        gridSquares: [{ x: 1, y: 1, height: 1, width: 1, angle: 90, gridSquareId: 1, image: "test/image.jpg" }],
        dataCollectionGroup: { experimentTypeName: "Tomography" },
      }),
      ["?hideEmptySearchMaps=true"],
    );

    const checkbox = await screen.findByLabelText("Hide empty search maps");

    fireEvent.click(checkbox);
    await waitFor(() => expect(router.state.location.search).toBe("?hideEmptySearchMaps=true"));
    fireEvent.click(checkbox);
    await waitFor(() => expect(router.state.location.search).toBe("?hideEmptySearchMaps=false"));
  });

  it("should should update search if tilescan is selected", async () => {
    const { router } = renderWithRoute(<AtlasPage />, baseLoader);

    const button = await screen.findByText("Tiles");

    fireEvent.click(button);
    await waitFor(() => expect(router.state.location.search).toBe("?atlasType=Tilescan"));
  });

  it("should display search map if experiment type is tomography", async () => {
    renderWithRoute(<AtlasPage />, () => ({
      ...baseLoaderDict,
      dataCollectionGroup: { experimentTypeName: "Tomography" },
    }));

    await screen.findByText("Search Map");
  });

  it("should calculate tomogram area scaling factor", async () => {
    renderWithRoute(<AtlasPage />, () => ({
      ...baseLoaderDict,
      gridSquares: [{ x: 1, y: 1, height: 1, width: 1, angle: 90, gridSquareId: 1, image: "test/image.jpg" }],
      dataCollectionGroup: { experimentTypeName: "Tomography" },
    }));

    fireEvent.click(await screen.findByTestId("square-0"));

    await waitFor(() =>
      expect(SearchMap).toHaveBeenCalledWith(
        {
          scalingFactor: expect.closeTo(1.024e-8, 5),
          gridSquare: {
            angle: 90,
            gridSquareId: 1,
            height: 1,
            image: "test/image.jpg",
            width: 1,
            x: 1,
            y: 1,
          },
        },
        {},
      ),
    );
  });
});
