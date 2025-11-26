import path from "node:path";

import express, { Router, type Express, type Request, type Response } from "express";
import { z } from "zod";

import { MeetingMoodService } from "../services/meetingMoodService.js";
import { MoodStreamBroker } from "../sse/moodStreamBroker.js";

const reactionSchema = z.object({
  emoji: z.string().min(1).max(4),
  channel: z.string().max(32).optional()
});

const meetingIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[a-zA-Z0-9-_]+$/);

const moodService = new MeetingMoodService();
const streamBroker = new MoodStreamBroker(moodService);

export function registerRoutes(app: Express): void {
  const api = Router();

  const staticDir = path.resolve(process.cwd(), "public");
  app.use(express.static(staticDir));

  api.post(
    "/meetings/:meetingId/reactions",
    (req: Request<{ meetingId: string }>, res: Response): void => {
      const parseResult = reactionSchema.safeParse(req.body);
      const meetingIdResult = meetingIdSchema.safeParse(req.params.meetingId);

      if (!parseResult.success || !meetingIdResult.success) {
        res.status(400).json({
          error: "invalid-payload",
          details: {
            body: parseResult.success ? null : parseResult.error.flatten(),
            meetingId: meetingIdResult.success ? null : meetingIdResult.error.flatten()
          }
        });
        return;
      }

      const summary = moodService.submitReaction(meetingIdResult.data, parseResult.data);
      res.status(202).json(summary);
    }
  );

  api.get(
    "/meetings/:meetingId",
    (req: Request<{ meetingId: string }>, res: Response): void => {
      const meetingIdResult = meetingIdSchema.safeParse(req.params.meetingId);
      if (!meetingIdResult.success) {
        res.status(400).json({
          error: "invalid-meeting-id",
          details: meetingIdResult.error.flatten()
        });
        return;
      }

      const summary = moodService.getSummary(meetingIdResult.data);
      res.json(summary);
    }
  );

  api.delete(
    "/meetings/:meetingId",
    (req: Request<{ meetingId: string }>, res: Response): void => {
      const meetingIdResult = meetingIdSchema.safeParse(req.params.meetingId);
      if (!meetingIdResult.success) {
        res.status(400).json({
          error: "invalid-meeting-id",
          details: meetingIdResult.error.flatten()
        });
        return;
      }

      moodService.resetMeeting(meetingIdResult.data);
      streamBroker.closeMeetingStreams(meetingIdResult.data);
      res.status(204).send();
    }
  );

  api.get(
    "/meetings/:meetingId/stream",
    (req: Request<{ meetingId: string }>, res: Response): void => {
      const meetingIdResult = meetingIdSchema.safeParse(req.params.meetingId);
      if (!meetingIdResult.success) {
        res.status(400).json({
          error: "invalid-meeting-id",
          details: meetingIdResult.error.flatten()
        });
        return;
      }

      streamBroker.register(meetingIdResult.data, res);
    }
  );

  app.use("/api", api);
}

export { moodService, streamBroker };
