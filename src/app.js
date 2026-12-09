import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { createInstagramClient, UpstreamError } from './instagram.js';

// Instagram user access tokens are opaque URL-safe strings; reject anything else before it goes upstream.
const TOKEN_PATTERN = /^[A-Za-z0-9_.-]{20,1024}$/;

/** Extracts the Bearer token of a request, or returns null when absent or malformed. */
export function readToken(req) {
  const match = /^Bearer (\S+)$/.exec(req.get('authorization') ?? '');
  return match && TOKEN_PATTERN.test(match[1]) ? match[1] : null;
}

function readLimit(raw) {
  if (raw === undefined) return 25;
  if (typeof raw !== 'string' || !/^\d{1,2}$/.test(raw)) return null;
  const value = Number(raw);
  return value >= 1 && value <= 50 ? value : null;
}

export function createApp(config, { instagram, logger = console } = {}) {
  const client =
    instagram ??
    createInstagramClient({
      baseUrl: config.instagramUrl,
      version: config.instagramVersion,
      timeoutMs: config.instagramTimeoutMs,
      logger,
    });

  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin: config.corsOrigins,
      methods: ['GET', 'OPTIONS'],
      allowedHeaders: ['Authorization'],
    }),
  );
  if (config.rateLimitPerMinute > 0) {
    app.use(
      rateLimit({
        windowMs: 60_000,
        limit: config.rateLimitPerMinute,
        standardHeaders: 'draft-7',
        legacyHeaders: false,
      }),
    );
  }
  // Read-only API: no request bodies are accepted.
  app.use(express.json({ limit: '1kb' }));

  app.get('/healthz', (_req, res) => res.json({ status: 'ok' }));

  app.get('/api/user', async (req, res, next) => {
    const token = readToken(req);
    if (!token) {
      return res.status(401).json({
        error:
          'Send a valid Instagram token as "Authorization: Bearer <token>"',
      });
    }
    const limit = readLimit(req.query.limit);
    if (limit === null)
      return res
        .status(400)
        .json({ error: '"limit" must be an integer from 1 to 50' });

    try {
      const [profile, media] = await Promise.all([
        client.getUserProfile(token),
        client.getRecentMedia(token, { limit }),
      ]);
      res.set('Cache-Control', 'no-store').json({ profile, media });
    } catch (error) {
      next(error);
    }
  });

  app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

  // Express identifies error handlers by their 4 parameters, hence the unused `_next`.
  app.use((error, _req, res, _next) => {
    if (error instanceof UpstreamError)
      return res.status(error.status).json({ error: error.message });
    if (error.type === 'entity.too.large')
      return res.status(413).json({ error: 'Request body too large' });
    if (error.status && error.status < 500)
      return res.status(error.status).json({ error: 'Bad request' });
    logger.error('[http] unexpected error:', error.message);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
