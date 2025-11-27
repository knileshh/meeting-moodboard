import { describe, expect, it } from "vitest";

import { MeetingMoodService } from "../../services/meetingMoodService.js";

describe("MeetingMoodService", () => {
  it("aggregates emoji reactions and surfaces mood score", () => {
    const service = new MeetingMoodService();
    service.submitReaction("weekly-sync", { emoji: "😀" });
    service.submitReaction("weekly-sync", { emoji: "😐" });
    service.submitReaction("weekly-sync", { emoji: "😠" });

    const summary = service.getSummary("weekly-sync");

    expect(summary.totalReactions).toBe(3);
    expect(summary.sentimentCounts.positive).toBe(1);
    expect(summary.sentimentCounts.neutral).toBe(1);
    expect(summary.sentimentCounts.negative).toBe(1);
    expect(summary.moodScore).toBeTypeOf("number");
    expect(summary.recommendedCadence.length).toBeGreaterThan(0);
  });

  it("notifies live listeners", () => {
    const service = new MeetingMoodService();
    const updates: number[] = [];
    const unsubscribe = service.onUpdate("retro", (summary) => {
      updates.push(summary.totalReactions);
    });

    service.submitReaction("retro", { emoji: "🙂" });
    service.submitReaction("retro", { emoji: "😢" });
    unsubscribe();
    service.submitReaction("retro", { emoji: "🙂" });

    expect(updates).toEqual([1, 2]);
  });
});
