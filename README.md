# Privacy-First Meeting Moodboard

A tiny Node.js service that captures emoji-only reactions during remote meetings and turns them into an anonymized, real-time mood dashboard. It is intentionally minimal so you can explain it in an interview while still showcasing modern Node practices: streaming APIs, guardrails around privacy, and modular design.

## Why it is interesting

- **Privacy by design**: only emoji events are accepted; no display names or free text ever touch storage. Data is aggregated in memory and pruned to a rolling window.
- **Explainable sentiment**: emoji signals are mapped to simple sentiment buckets with deterministic rules, letting you justify every score.
- **Realtime transparency**: a Server-Sent Events (SSE) stream keeps a lightweight web UI (or any client) in sync without needing WebSockets infrastructure.
- **Extensible core**: the `MeetingMoodService` exposes subscription hooks so you can plug in alerts, analytics, or persistence without rewriting the rules engine.

## Project tour

- `src/app.ts` – Express app factory with security middleware.
- `src/routes/index.ts` – HTTP API surface (`POST /api/meetings/:id/reactions`, `GET /api/meetings/:id`, streaming endpoint, reset).
- `src/services/meetingMoodService.ts` – in-memory aggregator plus listener registry for live updates.
- `src/domain/emojiSentiment.ts` – rule table mapping emojis to sentiment labels and intensities.
- `src/sse/moodStreamBroker.ts` – handles SSE clients with heartbeats and graceful teardown.
- `public/index.html` – tiny vanilla UI that subscribes to the stream and visualises recent shifts.
- `src/services/__tests__/meetingMoodService.test.ts` – Vitest coverage for aggregation and subscriber notifications.

## Running it locally

```powershell
Set-Location -Path "d:\Development\Personal\Node.js\Node.js 001"
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000) and start tapping the emoji palette. The dashboard connects to `daily-standup` by default; pass `?meeting=client-retro` to fork another room.

## API quick reference

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/meetings/:meetingId/reactions` | Accepts `{ "emoji": "😀" }`; responds with the updated aggregate snapshot. |
| `GET` | `/api/meetings/:meetingId` | Returns the latest `MoodSummary` without opening a stream. |
| `GET` | `/api/meetings/:meetingId/stream` | SSE feed emitting `boot` + `mood-update` events for live dashboards. |
| `DELETE` | `/api/meetings/:meetingId` | Wipes the rolling window and closes existing streams. |

## Talking points for the interview

- **Privacy guardrails**: outline how the schema rejects free-form text, only keeps counts, and trims history to 20 signals.
- **Signal scoring**: describe the deterministic rule table (`emojiSentiment.ts`) and why you favoured transparent heuristics over opaque ML for trust.
- **Realtime stream**: explain why SSE is sufficient (fire-and-forget, low overhead) and how clients auto-reconnect.
- **Extensibility ideas**: persistence via Redis, configurable emoji packs per team, or policy webhooks that fire when `moodScore` dips.
- **Testing/resilience**: mention unit coverage and how the listener abstraction enabled simple SSE broadcasting.

## Scripts

- `npm run dev` – start the API with hot reload via `ts-node-dev`.
- `npm run build` – generate the production build in `dist/`.
- `npm run start` – run the compiled server.
- `npm test` – run Vitest.

This is deliberately small: you can clone or recreate it quickly, yet it sparks a broader discussion about privacy-first telemetry, real-time UX, and modular Node.js architecture.
