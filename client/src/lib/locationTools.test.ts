import { afterEach, describe, expect, it, vi } from "vitest";
import { findLandmarks, findPlaces } from "./geocoding";
import { filterByName, isSameSpot, parseCoordinates, suggestName } from "./locationTools";

describe("parseCoordinates", () => {
  it.each([
    ["-32.06, 115.65", -32.06, 115.65],
    ["-32.06 115.65", -32.06, 115.65],
    ["32.06S 115.65E", -32.06, 115.65],
    ["32°03.6'S 115°39.0'E", -32.06, 115.65],
    ["32 03 36 S, 115 39 0 E", -32.06, 115.65],
    ["40.5N, 73.9W", 40.5, -73.9],
  ])("reads %s", (input, lat, lon) => {
    const result = parseCoordinates(input);
    expect(result?.lat).toBeCloseTo(lat, 5);
    expect(result?.lon).toBeCloseTo(lon, 5);
  });

  it.each(["Fremantle", "", "12", "-95, 115", "32 75 S 115 0 E", "Mile 5 Beach", "6000 WA"])(
    "rejects %s",
    input => expect(parseCoordinates(input)).toBeNull()
  );
});

it("matches the same spot and names a fix from the nearest known place", () => {
  const mandurah = { name: "Mandurah", lat: -32.53, lon: 115.682 };
  expect(isSameSpot(mandurah, { lat: -32.5302, lon: 115.6821 })).toBe(true);
  expect(isSameSpot(mandurah, { lat: -32.54, lon: 115.682 })).toBe(false);
  expect(suggestName({ lat: -32.55, lon: 115.7 }, [mandurah])).toBe("Near Mandurah");
  expect(suggestName({ lat: -31, lon: 115 }, [mandurah])).toBe("My location");
  expect(filterByName([mandurah], "mand")).toHaveLength(1);
});

describe("place search", () => {
  afterEach(() => vi.unstubAllGlobals());
  const stub = (body: unknown) =>
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body))));

  it("puts Australian towns first", async () => {
    stub({
      results: [
        { name: "Augusta", latitude: 33.47, longitude: -81.97, country_code: "US" },
        { name: "Augusta", latitude: -34.31, longitude: 115.16, country_code: "AU" },
      ],
    });
    expect((await findPlaces("Augusta"))[0].lat).toBe(-34.31);
  });

  it("reads landmark results", async () => {
    stub([{ name: "Hillarys Boat Harbour", display_name: "Hillarys Boat Harbour, Hillarys, Perth", lat: "-31.8251234", lon: "115.7361234" }]);
    expect(await findLandmarks("hillarys", { lat: -32, lon: 115 })).toEqual([
      { name: "Hillarys Boat Harbour", lat: -31.82512, lon: 115.73612, description: "Hillarys, Perth" },
    ]);
  });
});
