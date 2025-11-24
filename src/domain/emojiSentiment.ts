export type SentimentLabel = "positive" | "neutral" | "negative" | "unknown";

interface EmojiSentiment {
  sentiment: SentimentLabel;
  intensity: number;
  rationale: string;
}

const EMOJI_SENTIMENT_MAP: Record<string, EmojiSentiment> = {
  "😀": { sentiment: "positive", intensity: 0.9, rationale: "classic smile" },
  "😄": { sentiment: "positive", intensity: 0.95, rationale: "big grin" },
  "😊": { sentiment: "positive", intensity: 0.8, rationale: "warm smile" },
  "🙂": { sentiment: "positive", intensity: 0.6, rationale: "soft smile" },
  "😍": { sentiment: "positive", intensity: 1, rationale: "strong delight" },
  "🤩": { sentiment: "positive", intensity: 0.95, rationale: "high excitement" },
  "👍": { sentiment: "positive", intensity: 0.7, rationale: "approval" },
  "🤝": { sentiment: "positive", intensity: 0.7, rationale: "collaboration" },
  "🙌": { sentiment: "positive", intensity: 0.8, rationale: "celebration" },
  "😐": { sentiment: "neutral", intensity: 0.4, rationale: "flat" },
  "🤔": { sentiment: "neutral", intensity: 0.5, rationale: "thinking" },
  "😶": { sentiment: "neutral", intensity: 0.2, rationale: "reserved" },
  "👀": { sentiment: "neutral", intensity: 0.5, rationale: "observing" },
  "✋": { sentiment: "neutral", intensity: 0.3, rationale: "pause" },
  "😓": { sentiment: "negative", intensity: 0.7, rationale: "concern" },
  "😟": { sentiment: "negative", intensity: 0.8, rationale: "worry" },
  "😞": { sentiment: "negative", intensity: 0.6, rationale: "disappointment" },
  "😠": { sentiment: "negative", intensity: 0.9, rationale: "anger" },
  "😢": { sentiment: "negative", intensity: 0.8, rationale: "sad" },
  "💤": { sentiment: "negative", intensity: 0.6, rationale: "fatigue" },
  "⚠️": { sentiment: "negative", intensity: 0.7, rationale: "risk" }
};

export function classifyEmoji(emoji: string): EmojiSentiment {
  const entry = EMOJI_SENTIMENT_MAP[emoji];
  if (!entry) {
    return {
      sentiment: "unknown",
      intensity: 0,
      rationale: "emoji not mapped"
    };
  }
  return entry;
}

export const trackedEmojis = Object.keys(EMOJI_SENTIMENT_MAP);
