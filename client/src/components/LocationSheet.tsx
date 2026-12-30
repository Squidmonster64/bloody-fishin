/**
 * LocationSheet — the one place to choose or save a location: search by text or
 * coordinates, use GPS, or tap a saved/built-in spot. Tap a row to load it, star to save it.
 */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LOCATIONS, type Location } from "@/lib/fishingEngine";
import { findLandmarks, findPlaces, type PlaceMatch } from "@/lib/geocoding";
import {
  filterByName,
  getGpsFix,
  isSameSpot,
  parseCoordinates,
  suggestName,
  type GpsFix,
} from "@/lib/locationTools";
import type { MySpot } from "@/hooks/useMySpots";

interface Props {
  current: Location;
  spots: MySpot[];
  onChoose: (loc: Location) => void;
  onSave: (name: string, lat: number, lon: number) => void;
  onUnsave: (id: string) => void;
  onClose: () => void;
}

const heading = "mb-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]";
const primary =
  "min-h-[44px] flex-1 rounded bg-[var(--action)] px-3 text-sm font-bold text-white hover:opacity-90";
const secondary =
  "min-h-[44px] flex-1 rounded bg-[var(--surface-raised)] px-3 text-sm font-semibold text-[var(--text)] hover:opacity-90";

export function LocationSheet({ current, spots, onChoose, onSave, onUnsave, onClose }: Props) {
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<PlaceMatch[]>([]);
  const [searchState, setSearchState] = useState<"idle" | "searching" | "done">("idle");
  const [fromOsm, setFromOsm] = useState(false);
  const [error, setError] = useState("");
  const [locating, setLocating] = useState(false);
  const [fix, setFix] = useState<GpsFix | null>(null);
  const [fixName, setFixName] = useState("");
  const request = useRef<AbortController | null>(null);
  const suggestTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const open = useRef(true);

  const text = query.trim();
  const typedCoordinates = parseCoordinates(text);
  const groups = Object.entries(LOCATIONS);
  const mySpots = text ? filterByName(spots, text) : spots;

  useEffect(() => {
    open.current = true;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      open.current = false;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function runSearch(term: string, landmarks: boolean) {
    // A pending as-you-type lookup must not replace the search just asked for.
    clearTimeout(suggestTimer.current);
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setSearchState("searching");
    setError("");
    try {
      let results = landmarks
        ? await findLandmarks(term, current, controller.signal).catch(() => [])
        : [];
      const osm = results.length > 0;
      if (!osm) results = await findPlaces(term, controller.signal);
      if (controller.signal.aborted) return;
      setMatches(results);
      setFromOsm(osm);
      setSearchState("done");
    } catch {
      if (controller.signal.aborted) return;
      setMatches([]);
      setSearchState("idle");
      setError("Search needs a signal. Your saved spots still work, or type coordinates.");
    }
  }

  // Town and island suggestions as you type; harbours and reefs come from Search.
  useEffect(() => {
    request.current?.abort();
    setMatches([]);
    setFromOsm(false);
    setError("");
    setSearchState("idle");
    if (text.length < 3 || typedCoordinates) return;
    suggestTimer.current = setTimeout(() => runSearch(text, false), 400);
    return () => {
      clearTimeout(suggestTimer.current);
      request.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  function choose(loc: Location) {
    onChoose({ name: loc.name, lat: loc.lat, lon: loc.lon });
    onClose();
  }

  function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    (document.activeElement as HTMLElement | null)?.blur();
    if (typedCoordinates) {
      choose({ name: `${typedCoordinates.lat.toFixed(4)}, ${typedCoordinates.lon.toFixed(4)}`, ...typedCoordinates });
    } else if (text.length >= 2) {
      runSearch(text, true);
    }
  }

  async function locate() {
    setLocating(true);
    setError("");
    try {
      const position = await getGpsFix();
      if (!open.current) return;
      setFix(position);
      setFixName(suggestName(position, [...spots, ...groups.flatMap(([, locs]) => locs)]));
    } catch (e) {
      if (open.current) setError(e instanceof Error ? e.message : "Couldn't get a GPS fix.");
    } finally {
      if (open.current) setLocating(false);
    }
  }

  function useFix(save: boolean) {
    if (!fix) return;
    const name = fixName.trim() || "My location";
    if (save) onSave(name, fix.lat, fix.lon);
    choose({ name, lat: fix.lat, lon: fix.lon });
  }

  function row(loc: Location, detail?: string) {
    const saved = spots.find(spot => isSameSpot(spot, loc));
    const active = isSameSpot(loc, current);
    return (
      <div
        key={`${loc.name}-${loc.lat},${loc.lon}`}
        className={`flex items-stretch rounded-lg border ${
          active
            ? "border-[var(--action)] bg-[color-mix(in_srgb,var(--action)_15%,transparent)]"
            : "border-[var(--border)] bg-[var(--app-bg)]"
        }`}
      >
        <button
          type="button"
          onClick={() => choose(loc)}
          className="min-h-[48px] min-w-0 flex-1 px-4 py-2 text-left text-base font-semibold text-[var(--text)]"
        >
          <span className="block truncate">{loc.name}</span>
          {detail && (
            <span className="block truncate text-xs font-normal text-[var(--text-muted)]">{detail}</span>
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            if (!saved) onSave(loc.name, loc.lat, loc.lon);
            else if (confirm(`Remove "${saved.name}" from My Spots?`)) onUnsave(saved.id);
          }}
          aria-label={saved ? `Remove ${loc.name} from My Spots` : `Save ${loc.name} to My Spots`}
          aria-pressed={!!saved}
          className={`min-w-[48px] text-xl ${saved ? "text-[var(--action)]" : "text-[var(--text-muted)]"}`}
        >
          {saved ? "★" : "☆"}
        </button>
      </div>
    );
  }

  const builtIn = text
    ? groups.map(([group, locs]) => [group, filterByName(locs, text)] as const).filter(([, locs]) => locs.length)
    : groups;

  // Portalled so the sticky controls bar and bottom tabs cannot sit on top of it.
  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/65 min-[700px]:items-start min-[700px]:pt-[8vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Choose location"
      onClick={event => event.target === event.currentTarget && onClose()}
    >
      <div className="flex h-[88svh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-[var(--border)] bg-[var(--surface)] shadow-2xl min-[700px]:h-auto min-[700px]:max-h-[80vh] min-[700px]:max-w-lg min-[700px]:rounded-2xl min-[700px]:border">
        <div className="border-b border-[var(--border)] px-4 pb-3 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-[var(--text)]">Location</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center text-xl text-[var(--text-muted)] hover:text-[var(--text)]"
            >
              ×
            </button>
          </div>
          <form onSubmit={submitSearch} className="flex gap-2" role="search">
            <input
              type="search"
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Place or coordinates"
              aria-label="Search for a location"
              autoComplete="off"
              autoCorrect="off"
              enterKeyHint="search"
              className="min-h-[48px] min-w-0 flex-1 rounded border border-[var(--border)] bg-[var(--app-bg)] px-3 text-base text-[var(--text)] focus:border-[var(--action)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={text.length < 2}
              className="min-h-[48px] rounded bg-[var(--action)] px-4 text-sm font-bold text-white disabled:opacity-50"
            >
              Search
            </button>
          </form>
          {!fix && (
            <button
              type="button"
              onClick={locate}
              disabled={locating}
              className="mt-2 min-h-[48px] w-full rounded border border-[var(--action)] bg-[color-mix(in_srgb,var(--action)_12%,transparent)] px-3 text-left text-base font-bold text-[var(--action)] disabled:opacity-70"
            >
              {locating ? "Getting GPS fix…" : "Use my current location"}
            </button>
          )}
          {error && (
            <p role="alert" className="mt-2 text-sm text-[var(--danger)]">
              {error}
            </p>
          )}
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-4 pb-[calc(2rem+env(safe-area-inset-bottom))]">
          {fix && (
            <section className="rounded-lg border border-[var(--action)] p-3">
              <label htmlFor="gps-spot-name" className="text-sm font-bold text-[var(--text)]">
                You are here
              </label>
              <p className="mb-2 text-xs text-[var(--text-muted)]">
                {fix.lat.toFixed(5)}, {fix.lon.toFixed(5)} · accurate to about {fix.accuracyM} m
              </p>
              <input
                id="gps-spot-name"
                value={fixName}
                onChange={event => setFixName(event.target.value)}
                onFocus={event => event.target.select()}
                placeholder="Name this spot"
                className="mb-2 min-h-[44px] w-full rounded border border-[var(--border)] bg-[var(--app-bg)] px-3 text-base text-[var(--text)] focus:border-[var(--action)] focus:outline-none"
              />
              <div className="flex gap-2">
                <button type="button" onClick={() => useFix(true)} className={primary}>
                  Save spot
                </button>
                <button type="button" onClick={() => useFix(false)} className={secondary}>
                  Just show forecast
                </button>
              </div>
            </section>
          )}

          {typedCoordinates && (
            <section>
              <h3 className={heading}>Coordinates</h3>
              {row({
                name: `${typedCoordinates.lat.toFixed(4)}, ${typedCoordinates.lon.toFixed(4)}`,
                ...typedCoordinates,
              })}
            </section>
          )}

          {mySpots.length > 0 && (
            <section>
              <h3 className={heading}>My Spots</h3>
              <div className="space-y-2">{mySpots.map(spot => row(spot, spot.notes))}</div>
            </section>
          )}

          {text && !typedCoordinates && (
            <section aria-live="polite">
              {(matches.length > 0 || searchState !== "idle") && <h3 className={heading}>Search results</h3>}
              {searchState === "searching" && (
                <p className="text-sm text-[var(--text-muted)]">Searching…</p>
              )}
              <div className="space-y-2">{matches.map(match => row(match, match.description))}</div>
              {searchState === "done" && !fromOsm && (
                <p className="mt-2 text-xs text-[var(--text-muted)]">
                  {matches.length ? "Not listed? " : "No match yet. "}
                  Press Search to look for harbours, ramps, reefs and beaches.
                </p>
              )}
              {fromOsm && (
                <p className="mt-2 text-xs text-[var(--text-muted)]">
                  Results ©{" "}
                  <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
                    OpenStreetMap contributors
                  </a>
                </p>
              )}
            </section>
          )}

          {builtIn.map(([group, locs]) => (
            <section key={group}>
              <h3 className={heading}>{group}</h3>
              <div className="space-y-2">{locs.map(loc => row(loc))}</div>
            </section>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
}
