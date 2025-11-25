import { classifyEmoji, SentimentLabel, trackedEmojis } from "../domain/emojiSentiment.js";

export interface ReactionPayload {
  emoji: string;
  channel?: string;
}

export interface MoodSummary {
  meetingId: string;
  totalReactions: number;
  sentimentCounts: Record<SentimentLabel, number>;
  emojiCounts: Record<string, number>;
  moodScore: number;
  dominantSentiment: SentimentLabel;
  intensityAverage: number;
  lastUpdated: string | null;
  recommendedCadence: string;
  recentWindow: Array<{ sentiment: SentimentLabel; timestamp: number }>;
}

interface MeetingState {
  summary: MoodSummary;
  cumulativeIntensity: number;
  recentWindow: Array<{ sentiment: SentimentLabel; timestamp: number }>;
}

const MAX_WINDOW_LENGTH = 20;

type UpdateListener = (summary: MoodSummary) => void;

type ListenerRegistry = Map<string, Set<UpdateListener>>;

export class MeetingMoodService {
  private readonly meetings = new Map<string, MeetingState>();
  private readonly listeners: ListenerRegistry = new Map();

  submitReaction(meetingId: string, payload: ReactionPayload): MoodSummary {
    if (!trackedEmojis.includes(payload.emoji)) {
      console.warn(`Emoji ${payload.emoji} not mapped; defaulting to unknown sentiment.`);
    }

    const classification = classifyEmoji(payload.emoji);

    const state = this.ensureMeetingState(meetingId);
    const { summary } = state;

    summary.totalReactions += 1;

    if (!summary.emojiCounts[payload.emoji]) {
      summary.emojiCounts[payload.emoji] = 0;
    }
    summary.emojiCounts[payload.emoji] += 1;

    summary.sentimentCounts[classification.sentiment] += 1;

    state.cumulativeIntensity +=
      classification.sentiment === "negative"
        ? -classification.intensity
        : classification.intensity;

    state.recentWindow.push({ sentiment: classification.sentiment, timestamp: Date.now() });
    if (state.recentWindow.length > MAX_WINDOW_LENGTH) {
      state.recentWindow.shift();
    }

    summary.recentWindow = [...state.recentWindow];

    summary.moodScore = this.computeMoodScore(summary.sentimentCounts, summary.totalReactions);
    summary.dominantSentiment = this.computeDominantSentiment(summary.sentimentCounts);
    summary.intensityAverage = state.cumulativeIntensity / summary.totalReactions;
    summary.lastUpdated = new Date().toISOString();
    summary.recommendedCadence = this.computeCadence(summary);

    this.notifyListeners(meetingId, summary);

    return summary;
  }

  getSummary(meetingId: string): MoodSummary {
    return this.ensureMeetingState(meetingId).summary;
  }

  resetMeeting(meetingId: string): void {
    this.meetings.delete(meetingId);
    this.listeners.delete(meetingId);
  }

  onUpdate(meetingId: string, listener: UpdateListener): () => void {
    if (!this.listeners.has(meetingId)) {
      this.listeners.set(meetingId, new Set());
    }
    const meetingListeners = this.listeners.get(meetingId)!;
    meetingListeners.add(listener);
    return () => {
      meetingListeners.delete(listener);
      if (meetingListeners.size === 0) {
        this.listeners.delete(meetingId);
      }
    };
  }

  private ensureMeetingState(meetingId: string): MeetingState {
    let state = this.meetings.get(meetingId);
    if (!state) {
      state = {
        summary: {
          meetingId,
          totalReactions: 0,
          sentimentCounts: {
            positive: 0,
            neutral: 0,
            negative: 0,
            unknown: 0
          },
          emojiCounts: {},
          moodScore: 0,
          dominantSentiment: "unknown",
          intensityAverage: 0,
          lastUpdated: null,
          recommendedCadence: "gauge",
          recentWindow: []
        },
        cumulativeIntensity: 0,
        recentWindow: []
      };
      this.meetings.set(meetingId, state);
    }
    return state;
  }

  private notifyListeners(meetingId: string, summary: MoodSummary): void {
    const listeners = this.listeners.get(meetingId);
    if (!listeners?.size) {
      return;
    }
    for (const listener of listeners) {
      listener(summary);
    }
  }

  private computeMoodScore(
    counts: Record<SentimentLabel, number>,
    total: number
  ): number {
    if (!total) return 0;
    const positiveWeight = counts.positive + counts.neutral * 0.2;
    const negativeWeight = counts.negative + counts.unknown * 0.1;
    const score = (positiveWeight - negativeWeight) / total;
    return Number(score.toFixed(2));
  }

  private computeDominantSentiment(
    counts: Record<SentimentLabel, number>
  ): SentimentLabel {
    const entries = Object.entries(counts) as Array<[SentimentLabel, number]>;
    const [topSentiment, topCount] = entries.reduce(
      (acc, entry) => {
        if (entry[1] > acc[1]) {
          return entry;
        }
        return acc;
      },
      ["unknown", 0] as [SentimentLabel, number]
    );

    if (topCount === 0) {
      return "unknown";
    }

    return topSentiment;
  }

  private computeCadence(summary: MoodSummary): string {
    if (!summary.totalReactions) return "gauge";

    if (summary.dominantSentiment === "negative" && summary.moodScore < -0.2) {
      return "slow down";
    }

    if (summary.dominantSentiment === "positive" && summary.moodScore > 0.4) {
      return "keep pace";
    }

    if (summary.dominantSentiment === "neutral") {
      return "check-in";
    }

    return "gauge";
  }
}
