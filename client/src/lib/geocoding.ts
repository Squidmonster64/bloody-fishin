/**
 * Worldwide place search.
 * - findPlaces: Open-Meteo geocoding (towns, islands). Runs as the user types.
 * - findLandmarks: OpenStreetMap Nominatim (harbours, ramps, reefs, beaches). Its usage
 *   policy forbids autocomplete, so call it only when the user presses Search.
 */
export interface PlaceMatch {
  name: string;
  lat: number;
  lon: number;
  description: string;
}

const UNAVAILABLE = "Place search is unavailable right now.";
const SUFFIX = /[\s,]+(?:WA|NSW|VIC|QLD|SA|TAS|NT|ACT|Australia|United States|USA|UK)$/i;

interface OpenMeteoPlace {
  name: string;
  latitude: number;
  longitude: number;
  admin1?: string;
  country?: string;
  country_code?: string;
}

export async function findPlaces(query: string, signal?: AbortSignal): Promise<PlaceMatch[]> {
  const name = query.trim();
  if (name.length < 2) return [];
  const search = async (term: string) => {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.searchParams.set("name", term);
    url.searchParams.set("count", "10");
    url.searchParams.set("language", "en");
    url.searchParams.set("format", "json");
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(UNAVAILABLE);
    return ((await response.json()) as { results?: OpenMeteoPlace[] }).results ?? [];
  };
  let results = await search(name);
  if (!results.length) {
    const simplerName = name.replace(SUFFIX, "").trim();
    if (simplerName && simplerName !== name) results = await search(simplerName);
  }

  // Australian matches first; the provider's own order is kept within each group.
  const au = (place: OpenMeteoPlace) => (place.country_code === "AU" ? 0 : 1);
  return [...results]
    .sort((a, b) => au(a) - au(b))
    .slice(0, 6)
    .map(result => ({
      name: result.name,
      lat: result.latitude,
      lon: result.longitude,
      description: [result.admin1, result.country].filter(Boolean).join(", "),
    }));
}

export async function findLandmarks(
  query: string,
  near: { lat: number; lon: number },
  signal?: AbortSignal
): Promise<PlaceMatch[]> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", query.trim());
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "8");
  url.searchParams.set("accept-language", "en");
  // Prefer (not restrict to) results around the location already on screen.
  url.searchParams.set(
    "viewbox",
    [near.lon - 4, near.lat + 4, near.lon + 4, near.lat - 4].map(n => n.toFixed(2)).join(",")
  );
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(UNAVAILABLE);
  const results = (await response.json()) as Array<{
    name?: string;
    display_name: string;
    lat: string;
    lon: string;
  }>;
  return results
    .map(result => {
      const parts = result.display_name.split(",").map(part => part.trim());
      const name = result.name?.trim() || parts[0];
      return {
        name,
        lat: Number(Number(result.lat).toFixed(5)),
        lon: Number(Number(result.lon).toFixed(5)),
        description: (parts[0] === name ? parts.slice(1) : parts).slice(0, 4).join(", "),
      };
    })
    .filter(match => Number.isFinite(match.lat) && Number.isFinite(match.lon));
}
