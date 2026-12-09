import { once } from 'node:events';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { UpstreamError } from '../src/instagram.js';

const TOKEN = 'IGAAtesttesttesttesttest';
const servers = [];

async function start(instagram, env = {}) {
  const config = loadConfig({
    NODE_ENV: 'test',
    RATE_LIMIT_PER_MINUTE: '0',
    ...env,
  });
  const server = createApp(config, {
    instagram,
    logger: { error: () => {} },
  }).listen(0);
  await once(server, 'listening');
  servers.push(server);
  return `http://127.0.0.1:${server.address().port}`;
}

const instagram = () => ({
  getUserProfile: vi.fn(async () => ({
    id: '1',
    username: 'jane',
    media_count: 1,
  })),
  getRecentMedia: vi.fn(async () => [{ id: 'm1' }]),
});

afterEach(() => servers.splice(0).forEach((server) => server.close()));

describe('GET /api/user', () => {
  it('returns profile and media for a valid Bearer token', async () => {
    const ig = instagram();
    const base = await start(ig);
    const res = await fetch(`${base}/api/user?limit=5`, {
      headers: { authorization: `Bearer ${TOKEN}` },
    });

    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({
      profile: { id: '1', username: 'jane', media_count: 1 },
      media: [{ id: 'm1' }],
    });
    expect(ig.getRecentMedia).toHaveBeenCalledWith(TOKEN, { limit: 5 });
  });

  it.each([undefined, 'Bearer short', 'Basic abc', `Bearer ${TOKEN}'; drop`])(
    'rejects a missing or malformed token (%s) with 401, without calling Instagram',
    async (authorization) => {
      const ig = instagram();
      const base = await start(ig);
      const res = await fetch(`${base}/api/user`, {
        headers: authorization ? { authorization } : {},
      });

      expect(res.status).toBe(401);
      expect(ig.getUserProfile).not.toHaveBeenCalled();
    },
  );

  it.each(['0', '51', 'abc', '1e1'])(
    'rejects limit=%s with 400',
    async (limit) => {
      const base = await start(instagram());
      const res = await fetch(`${base}/api/user?limit=${limit}`, {
        headers: { authorization: `Bearer ${TOKEN}` },
      });
      expect(res.status).toBe(400);
    },
  );

  it('passes safe upstream errors through and masks unexpected ones', async () => {
    const failing = instagram();
    failing.getUserProfile.mockRejectedValue(
      new UpstreamError(429, 'Instagram rate limit reached, try again later'),
    );
    let res = await fetch(`${await start(failing)}/api/user`, {
      headers: { authorization: `Bearer ${TOKEN}` },
    });
    expect(res.status).toBe(429);

    const broken = instagram();
    broken.getUserProfile.mockRejectedValue(
      new Error('db password is hunter2'),
    );
    res = await fetch(`${await start(broken)}/api/user`, {
      headers: { authorization: `Bearer ${TOKEN}` },
    });
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'Internal server error' });
  });

  it('sends security headers and only allows listed CORS origins', async () => {
    const base = await start(instagram(), {
      CORS_ORIGINS: 'https://viewer.example.test',
    });
    const allowed = await fetch(`${base}/healthz`, {
      headers: { origin: 'https://viewer.example.test' },
    });
    const denied = await fetch(`${base}/healthz`, {
      headers: { origin: 'https://evil.example.test' },
    });

    expect(allowed.headers.get('x-content-type-options')).toBe('nosniff');
    expect(allowed.headers.get('access-control-allow-origin')).toBe(
      'https://viewer.example.test',
    );
    expect(denied.headers.get('access-control-allow-origin')).toBeNull();
  });
});
