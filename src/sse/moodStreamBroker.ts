import type { Response } from "express";

import type { MeetingMoodService, MoodSummary } from "../services/meetingMoodService.js";

interface StreamClient {
  res: Response;
  keepAliveTimer: ReturnType<typeof setInterval>;
  unsubscribe: () => void;
}

export class MoodStreamBroker {
  private readonly clients = new Map<string, Set<StreamClient>>();

  constructor(private readonly moodService: MeetingMoodService) {}

  register(meetingId: string, res: Response): void {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    res.write(`event: boot\n`);
    res.write(`data: ${JSON.stringify(this.moodService.getSummary(meetingId))}\n\n`);

    const keepAliveTimer = setInterval(() => {
      res.write(`event: keep-alive\n`);
      res.write(`data: {}\n\n`);
    }, 20_000);

    const unsubscribe = this.moodService.onUpdate(meetingId, (summary: MoodSummary) => {
      res.write(`event: mood-update\n`);
      res.write(`data: ${JSON.stringify(summary)}\n\n`);
    });

    const client: StreamClient = { res, keepAliveTimer, unsubscribe };

    if (!this.clients.has(meetingId)) {
      this.clients.set(meetingId, new Set());
    }
    this.clients.get(meetingId)!.add(client);

    res.on("close", () => {
      this.dropClient(meetingId, client);
    });
    res.on("error", () => {
      this.dropClient(meetingId, client);
    });
  }

  closeMeetingStreams(meetingId: string): void {
    const meetingClients = this.clients.get(meetingId);
    if (!meetingClients) {
      return;
    }
    for (const client of meetingClients) {
      this.teardownClient(client);
      client.res.end();
    }
    this.clients.delete(meetingId);
  }

  private dropClient(meetingId: string, client: StreamClient): void {
    this.teardownClient(client);
    const meetingClients = this.clients.get(meetingId);
    if (!meetingClients) {
      return;
    }
    meetingClients.delete(client);
    if (meetingClients.size === 0) {
      this.clients.delete(meetingId);
    }
  }

  private teardownClient(client: StreamClient): void {
    clearInterval(client.keepAliveTimer);
    client.unsubscribe();
  }
}
