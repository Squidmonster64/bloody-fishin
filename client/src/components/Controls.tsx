/** Controls — location button, save star, date range, My Spots, Print */
import { useState } from "react";
import type { Location } from "@/lib/fishingEngine";
import { isSameSpot } from "@/lib/locationTools";
import type { FishingState } from "@/hooks/useFishingData";
import { LocationSheet } from "@/components/LocationSheet";
import { MySpotsManager } from "@/components/MySpotsManager";
import type { MySpot } from "@/hooks/useMySpots";

interface Props {
  state: FishingState;
  spots: MySpot[];
  onLocationChange: (loc: Location) => void;
  onDaysChange: (days: number) => void;
  onAddSpot: (name: string, lat: number, lon: number, notes?: string) => void;
  onUpdateSpot: (id: string, updates: Partial<Pick<MySpot, "name" | "lat" | "lon" | "notes">>) => void;
  onDeleteSpot: (id: string) => void;
  onPrint: () => void;
  onBrief: () => void;
  onCompare: () => void;
  onRefresh: () => void;
}

const field =
  "bg-[var(--app-bg)] border border-[var(--border)] text-[var(--text)] rounded px-3 py-2 focus:border-[var(--action)] focus:outline-none font-semibold";
const ghostBtn =
  "flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded border border-[var(--border)] bg-[var(--app-bg)] px-2.5 py-1.5 text-sm font-semibold text-[var(--text-muted)] transition-colors hover:border-[var(--action)] hover:text-[var(--text)]";

export function Controls({
  state,
  spots,
  onLocationChange,
  onDaysChange,
  onAddSpot,
  onUpdateSpot,
  onDeleteSpot,
  onPrint,
  onBrief,
  onCompare,
  onRefresh,
}: Props) {
  const [showLocations, setShowLocations] = useState(false);
  const savedSpot = spots.find(spot => isSameSpot(spot, state.location));

  function toggleSaved() {
    if (!savedSpot) onAddSpot(state.location.name, state.location.lat, state.location.lon);
    else if (confirm(`Remove "${savedSpot.name}" from My Spots?`)) onDeleteSpot(savedSpot.id);
  }

  return (
    <div className="controls-bar bg-[var(--surface)] border-b border-[var(--border)]">
      <div className="app-shell controls-inner px-3 py-2 flex flex-wrap items-center gap-2 min-[700px]:px-4">
      <div className="controls-location flex w-full items-center gap-2 sm:w-auto sm:flex-1 sm:max-w-md">
        <label className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap font-semibold">
          Location
        </label>
        <button
          type="button"
          onClick={() => setShowLocations(true)}
          className="phone-location-trigger flex min-h-[44px] min-w-0 flex-1 items-center justify-between gap-3 rounded border border-[var(--border)] bg-[var(--app-bg)] px-3 text-left text-base font-semibold text-[var(--text)] hover:border-[var(--action)]"
          aria-label={`Location: ${savedSpot?.name ?? state.location.name}. Change location`}
        >
          <span className="truncate">{savedSpot?.name ?? state.location.name}</span>
          <span className="text-[var(--action)]" aria-hidden="true">
            ⌄
          </span>
        </button>
        <button
          type="button"
          onClick={toggleSaved}
          aria-pressed={!!savedSpot}
          aria-label={savedSpot ? "Remove this location from My Spots" : "Save this location to My Spots"}
          title={savedSpot ? "Saved in My Spots" : "Save to My Spots"}
          className={`min-h-[44px] min-w-[44px] rounded border border-[var(--border)] bg-[var(--app-bg)] text-xl hover:border-[var(--action)] ${savedSpot ? "text-[var(--action)]" : "text-[var(--text-muted)]"}`}
        >
          {savedSpot ? "★" : "☆"}
        </button>
      </div>

      <div className="flex items-center gap-2">
        <label className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap font-semibold">
          Range
        </label>
        <select
          className={`min-h-[40px] text-sm font-medium ${field}`}
          value={state.days}
          onChange={e => onDaysChange(Number(e.target.value))}
        >
          {[3, 5, 7, 10, 14].map(d => (
            <option key={d} value={d}>
              {d} days
            </option>
          ))}
        </select>
      </div>

      {state.timezone && (
        <span className="text-xs text-[var(--text-muted)] bg-[var(--app-bg)] border border-[var(--border)] rounded px-2.5 py-1.5 hidden md:inline font-medium">
          {state.timezone.replace(/_/g, " ")}
        </span>
      )}

      <div className="controls-actions ml-auto flex items-center gap-2">
        <button
          onClick={onRefresh}
          disabled={state.loading}
          className="flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded border border-[var(--action)] bg-[color-mix(in_srgb,var(--action)_15%,transparent)] px-2.5 py-1.5 text-sm font-bold text-[var(--action)] transition-colors hover:bg-[var(--action)] hover:text-[var(--app-bg)] disabled:cursor-wait disabled:opacity-60"
          title="Refresh model forecast"
          aria-label="Refresh model forecast"
        >
          <span className={state.loading ? "animate-spin" : ""}>↻</span>
          <span className="hidden lg:inline">Refresh</span>
        </button>
        <button onClick={onCompare} className={ghostBtn} title="Compare fishing spots">
          <span className="hidden lg:inline">Compare</span>
          <span className="lg:hidden" aria-hidden>
            ⇄
          </span>
        </button>
        <button onClick={onBrief} className={ghostBtn} title="Share fishing briefing">
          <span className="hidden lg:inline">Brief</span>
          <span className="lg:hidden" aria-hidden>
            ↗
          </span>
        </button>
        <button onClick={onPrint} className={ghostBtn} title="Print forecast">
          <span className="hidden sm:inline">Print</span>
          <span className="sm:hidden" aria-hidden>
            ⎙
          </span>
        </button>
        <MySpotsManager
          spots={spots}
          onAddNew={() => setShowLocations(true)}
          onUpdate={onUpdateSpot}
          onDelete={onDeleteSpot}
          onLoad={onLocationChange}
        />
      </div>

      {showLocations && (
        <LocationSheet
          current={state.location}
          spots={spots}
          onChoose={onLocationChange}
          onSave={onAddSpot}
          onUnsave={onDeleteSpot}
          onClose={() => setShowLocations(false)}
        />
      )}
      </div>
    </div>
  );
}
