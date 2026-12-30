/** Pure helpers behind the location sheet: coordinate parsing, matching and naming. */
import type { Location } from "./fishingEngine";

export interface Coordinates {
  lat: number;
  lon: number;
}

const inRange = ({ lat, lon }: Coordinates) =>
  Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;

/**
 * Reads coordinates typed the way a GPS or chart shows them:
 * "-32.06, 115.65", "32.06S 115.65E", "32°03.6'S 115°39.0'E", "32 03 36 S, 115 39 0 E".
 * Returns null for anything else, so ordinary place names fall through to search.
 */
export function parseCoordinates(input: string): Coordinates | null {
  const text = input.trim().toUpperCase();
  const decimal = text.match(/^([+-]?\d{1,3}(?:\.\d+)?)\s*(?:,|\s)\s*([+-]?\d{1,3}(?:\.\d+)?)$/);
  if (decimal) {
    const result = { lat: Number(decimal[1]), lon: Number(decimal[2]) };
    return inRange(result) ? result : null;
  }

  const hemi = text.match(/^([\d\s.°º'′’"″”]+)([NS])[\s,]*([\d\s.°º'′’"″”]+)([EW])$/);
  if (!hemi) return null;
  const toDegrees = (part: string): number => {
    const numbers = (part.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
    if (numbers.length < 1 || numbers.length > 3) return NaN;
    const [degrees, minutes = 0, seconds = 0] = numbers;
    if (minutes >= 60 || seconds >= 60) return NaN;
    return degrees + minutes / 60 + seconds / 3600;
  };
  const result = {
    lat: toDegrees(hemi[1]) * (hemi[2] === "S" ? -1 : 1),
    lon: toDegrees(hemi[3]) * (hemi[4] === "W" ? -1 : 1),
  };
  return inRange(result) ? result : null;
}

/** Same spot for saving purposes: within roughly 50 m. */
export function isSameSpot(a: Coordinates, b: Coordinates): boolean {
  return Math.abs(a.lat - b.lat) < 0.0005 && Math.abs(a.lon - b.lon) < 0.0005;
}

export function distanceKm(a: Coordinates, b: Coordinates): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Offline name suggestion for a GPS fix: "Near Mandurah", else "My location". */
export function suggestName(position: Coordinates, known: Location[]): string {
  let best: { name: string; km: number } | null = null;
  for (const place of known) {
    const km = distanceKm(position, place);
    if (km <= 15 && (!best || km < best.km)) best = { name: place.name, km };
  }
  return best ? `Near ${best.name.replace(/^Near /, "")}` : "My location";
}

export function filterByName<T extends { name: string }>(items: T[], query: string): T[] {
  const words = query.toLowerCase().split(/[\s,]+/).filter(Boolean);
  return items.filter(item => words.every(word => item.name.toLowerCase().includes(word)));
}

export interface GpsFix extends Coordinates {
  accuracyM: number;
}

/** One GPS reading, with errors the user can act on. */
export function getGpsFix(): Promise<GpsFix> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("This device can't share its location."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        resolve({
          lat: Number(coords.latitude.toFixed(5)),
          lon: Number(coords.longitude.toFixed(5)),
          accuracyM: Math.round(coords.accuracy),
        }),
      error =>
        reject(
          new Error(
            error.code === 1
              ? "Location is blocked. Allow it for this site in your phone or browser settings, then try again."
              : error.code === 3
                ? "GPS took too long. Move into the open and try again."
                : "Couldn't get a GPS fix. Try again in the open."
          )
        ),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 15000 }
    );
  });
}
