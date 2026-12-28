import snapshot from "@/data/current-season.json";
import { currentNbaSeasonStartYear, seasonIdFromStartYear } from "@/lib/nba/seasons";

export type CurrentSeasonSnapshot = {
  seasonLabel: string;
  /** Date of the last game counted (YYYY-MM-DD). */
  asOf: string;
  wins: number;
  losses: number;
  confRank: number | null;
  note: string;
  sources: { label: string; url: string }[];
};

/**
 * Dated record for the season being played now. It returns null once `date` falls in a later
 * season, so an old snapshot is never shown as current.
 */
export function getCurrentSeasonSnapshot(date = new Date()): CurrentSeasonSnapshot | null {
  const seasonLabel = seasonIdFromStartYear(currentNbaSeasonStartYear(date));
  return snapshot.seasonLabel === seasonLabel ? snapshot : null;
}

export function formatAsOf(isoDate: string): string {
  return new Date(`${isoDate}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}
