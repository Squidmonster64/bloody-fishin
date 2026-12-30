/**
 * MySpotsManager — slide-out drawer for managing saved fishing spots.
 * Rename, add notes, delete or load. New spots are added from the LocationSheet.
 */
import { useState } from "react";
import type { MySpot } from "@/hooks/useMySpots";
import type { Location } from "@/lib/fishingEngine";

interface Props {
  spots: MySpot[];
  onAddNew: () => void;
  onUpdate: (id: string, updates: Partial<Pick<MySpot, "name" | "lat" | "lon" | "notes">>) => void;
  onDelete: (id: string) => void;
  onLoad: (loc: Location) => void;
}

export function MySpotsManager({ spots, onAddNew, onUpdate, onDelete, onLoad }: Props) {
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  // Edit form state
  const [editName, setEditName] = useState("");
  const [editNotes, setEditNotes] = useState("");

  function startEdit(spot: MySpot) {
    setEditId(spot.id);
    setEditName(spot.name);
    setEditNotes(spot.notes ?? "");
  }

  function handleEditSave(id: string) {
    if (!editName.trim()) return;
    onUpdate(id, { name: editName.trim(), notes: editNotes.trim() || undefined });
    setEditId(null);
  }

  function handleDelete(id: string) {
    if (confirm("Delete this spot?")) onDelete(id);
  }

  return (
    <>
      {/* Trigger button */}
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-[var(--app-bg)] border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--action)] rounded text-xs font-semibold transition-all duration-150 min-h-[36px]"
        title="My Saved Spots"
      >
        <span>📌</span>
        <span className="hidden sm:inline">My Spots</span>
        {spots.length > 0 && (
          <span className="bg-[var(--action)] text-white text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
            {spots.length}
          </span>
        )}
      </button>

      {/* Drawer overlay */}
      {open && (
        <div className="fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div className="flex-1 bg-black/60" onClick={() => setOpen(false)} />
          {/* Panel */}
          <div className="w-full max-w-sm bg-[var(--surface)] border-l border-[var(--border)] flex flex-col shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)] bg-[var(--app-bg)]">
              <div>
                <h2 className="text-[var(--action)] font-black text-base" style={{ fontFamily: "'Bebas Neue', Impact, sans-serif" }}>
                  📌 My Spots
                </h2>
                <p className="text-[var(--text-muted)] text-[10px]">{spots.length} saved location{spots.length !== 1 ? "s" : ""}</p>
              </div>
              <button onClick={() => setOpen(false)}
                className="text-[var(--text-muted)] hover:text-[var(--text)] text-xl leading-none p-1 min-w-[44px] min-h-[44px] flex items-center justify-center">
                ✕
              </button>
            </div>

            {/* Add new spot */}
            <div className="px-4 py-3 border-b border-[var(--border)]">
              <button onClick={() => { setOpen(false); onAddNew(); }}
                className="w-full flex items-center justify-center gap-2 bg-[var(--action)]/20 border border-[var(--action)]/50 text-[var(--action)] font-bold text-sm py-2.5 rounded-lg transition-colors min-h-[44px]">
                Add a spot
              </button>
            </div>

            {/* Spots list */}
            <div className="flex-1 overflow-y-auto">
              {spots.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-40 gap-2 text-center px-4">
                  <p className="text-3xl">🎣</p>
                  <p className="text-[var(--text-muted)] text-sm">No spots saved yet.</p>
                  <p className="text-[var(--text-muted)] text-xs">Add one by search or GPS, or tap the star beside any location.</p>
                </div>
              ) : (
                <ul className="divide-y divide-[var(--border)]">
                  {spots.map(spot => (
                    <li key={spot.id} className="px-4 py-3">
                      {editId === spot.id ? (
                        <div className="flex flex-col gap-2">
                          <input
                            type="text" value={editName} onChange={e => setEditName(e.target.value)}
                            className="bg-[var(--app-bg)] border border-[var(--action)] text-[var(--text)] text-sm rounded px-3 py-2 focus:outline-none min-h-[44px]"
                          />
                          <input
                            type="text" value={editNotes} onChange={e => setEditNotes(e.target.value)}
                            placeholder="Notes…"
                            className="bg-[var(--app-bg)] border border-[var(--border)] text-[var(--text)] text-sm rounded px-3 py-2 focus:border-[var(--action)] focus:outline-none min-h-[44px]"
                          />
                          <div className="flex gap-2">
                            <button onClick={() => handleEditSave(spot.id)}
                              className="flex-1 bg-[var(--success)] text-[var(--app-bg)] text-sm font-bold py-2 rounded hover:opacity-90 transition-colors min-h-[44px]">
                              Save
                            </button>
                            <button onClick={() => setEditId(null)}
                              className="flex-1 bg-[var(--surface-raised)] text-[var(--text)] text-sm py-2 rounded hover:bg-[var(--surface-raised)] transition-colors min-h-[44px]">
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p className="text-[var(--text)] font-semibold text-sm truncate">{spot.name}</p>
                              <p className="text-[var(--text-muted)] text-[10px] font-mono mt-0.5">
                                {spot.lat.toFixed(4)}, {spot.lon.toFixed(4)}
                              </p>
                              {spot.notes && (
                                <p className="text-[var(--text-muted)] text-[10px] mt-0.5 italic truncate">{spot.notes}</p>
                              )}
                              <p className="text-[var(--text-muted)] text-[9px] mt-0.5">
                                Saved {new Date(spot.savedAt).toLocaleDateString("en-AU")}
                              </p>
                            </div>
                            <div className="flex gap-1 flex-shrink-0">
                              <button
                                onClick={() => { onLoad(spot); setOpen(false); }}
                                className="bg-[var(--action)] text-white text-[10px] font-bold px-2 py-1 rounded hover:opacity-90 transition-colors min-w-[44px] min-h-[36px]"
                                title="Load this spot">
                                Load
                              </button>
                              <button
                                onClick={() => startEdit(spot)}
                                className="bg-[var(--surface-raised)] text-[var(--text-muted)] text-[10px] px-2 py-1 rounded hover:text-[var(--text)] hover:bg-[var(--surface-raised)] transition-colors min-w-[36px] min-h-[36px]"
                                title="Edit">
                                ✏️
                              </button>
                              <button
                                onClick={() => handleDelete(spot.id)}
                                className="bg-[var(--surface-raised)] text-[var(--danger)] text-[10px] font-bold px-2 py-1 rounded hover:bg-[color-mix(in_srgb,var(--danger)_20%,transparent)] transition-colors min-w-[44px] min-h-[36px]"
                                title="Delete this saved location">
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
