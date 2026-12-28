import { describe, expect, it } from "vitest";

import storiesFile from "@/data/season-stories.json";
import { getRequiredSeasonIds } from "@/lib/season-content-coverage";

describe("season-stories.json coverage", () => {
  it("has a non-empty blurb for every completed season", () => {
    const stories = storiesFile.stories as Record<string, { blurb?: string } | undefined>;
    const missing = getRequiredSeasonIds().filter((id) => {
      const row = stories[id];
      return !row || typeof row.blurb !== "string" || !row.blurb.trim();
    });
    expect(
      missing,
      `Add a season-stories entry for: ${missing.join(", ")} (or adjust getRequiredSeasonIds if intentional).`,
    ).toEqual([]);
  });
});
