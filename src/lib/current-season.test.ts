import { describe, expect, it } from "vitest";

import franchiseSeasons from "@/data/franchise-seasons.json";
import snapshot from "@/data/current-season.json";

import { formatAsOf, getCurrentSeasonSnapshot } from "./current-season";

describe("getCurrentSeasonSnapshot", () => {
  it("returns the snapshot during its own season", () => {
    expect(getCurrentSeasonSnapshot(new Date(`${snapshot.asOf}T12:00:00Z`))?.seasonLabel).toBe(
      snapshot.seasonLabel,
    );
  });

  it("drops the snapshot once the next season starts", () => {
    expect(getCurrentSeasonSnapshot(new Date(`${Number(snapshot.seasonLabel.slice(0, 4)) + 1}-10-25T12:00:00Z`))).toBeNull();
  });

  it("keeps the in-progress season out of the completed-season table", () => {
    expect(franchiseSeasons.map((s) => s.seasonLabel)).not.toContain(snapshot.seasonLabel);
  });

  it("formats the as-of date without a timezone shift", () => {
    expect(formatAsOf("2026-12-26")).toBe("December 26, 2026");
  });
});
