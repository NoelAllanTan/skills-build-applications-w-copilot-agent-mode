import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import { apiRouter } from './routes/api.js';

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.get('/health', (_request, response) => response.json({ ok: true }));
  app.use('/api', apiRouter);
  app.use((error: Error & { status?: number; code?: number }, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
    const status = error.status
      ?? (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError ? 400 : undefined)
      ?? (error.code === 11000 ? 409 : undefined)
      ?? 500;
    response.status(status).json({ error: status === 500 ? 'Internal server error' : error.message });
  });
  return app;
}
