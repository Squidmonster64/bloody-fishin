import { describe, expect, it } from "vitest";
import { findGoodRun, verdictWords } from "./decisionBrief";
import type { HourRow } from "./fishingEngine";

const row = (day: number, hour: number, windKt: number, extra: Partial<HourRow> = {}) => {
  const dateStr = `2027-01-${String(day).padStart(2, "0")}`;
  const hourLabel = `${String(hour).padStart(2, "0")}:00`;
  return {
    time: `${dateStr}T${hourLabel}`, dateStr, hour, hourLabel, windKt, gustKt: windKt + 2,
    swellH: 0.5, swellP: 12, waveH: 0.5, windWaveH: 0.2, thunderstorm: false, fishStars: 5, ...extra,
  } as HourRow;
};

describe("findGoodRun", () => {
  it("keeps Marginal hours out, even with five-star fishing", () => {
    const rows = [row(2, 6, 25), row(2, 7, 17), row(2, 8, 17), row(2, 9, 8), row(2, 10, 8), row(2, 11, 17)];
    const words = verdictWords("no-go", findGoodRun(rows, rows[0]));
    expect(words.now).toBe("Poor now");
    expect(words.next).toMatch(/^Next good run: Sat.* 09:00–11:00$/);
  });

  it("says when the good stretch ends", () => {
    const rows = [row(2, 6, 8), row(2, 7, 8), row(2, 8, 18)];
    expect(verdictWords("go", findGoodRun(rows, rows[0]))).toEqual({ now: "Good now", next: "Good until 08:00" });
  });

  it("names the day when a run crosses midnight, and skips one-hour gaps in the wind", () => {
    const rows = [row(2, 20, 25), row(2, 21, 8), row(2, 22, 25), row(2, 23, 8), row(3, 0, 8), row(3, 1, 25)];
    expect(verdictWords("no-go", findGoodRun(rows, rows[0])).next).toMatch(/Sat.* 23:00–Sun.* 01:00$/);
  });

  it("never calls hours good without marine data", () => {
    const none = { swellH: null, waveH: null, windWaveH: null };
    const rows = [row(2, 6, 5, none), row(2, 7, 5, none), row(2, 8, 5, none)];
    expect(verdictWords("outlook", findGoodRun(rows, rows[0]))).toEqual({ now: "Outlook only", next: "No good run in this forecast" });
  });
});
