import { describe, expect, it, vi } from 'vitest';
import { createInstagramClient } from '../src/instagram.js';

const silent = { error: () => {} };
const TOKEN = 'IGAAtesttesttesttesttest';

function client(fetchImpl) {
  return createInstagramClient({
    baseUrl: 'https://graph.example.test',
    version: 'v27.0',
    timeoutMs: 1000,
    fetchImpl,
    logger: silent,
  });
}

const json = (body, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }));

describe('instagram client', () => {
  it('maps the profile and sends the token as a Bearer header, not in the URL', async () => {
    const fetchImpl = vi.fn(() =>
      json({
        user_id: '1',
        id: 'app-scoped',
        username: 'jane',
        account_type: 'BUSINESS',
        media_count: 3,
      }),
    );
    const profile = await client(fetchImpl).getUserProfile(TOKEN);

    expect(profile).toEqual({
      id: '1',
      username: 'jane',
      account_type: 'BUSINESS',
      media_count: 3,
    });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url.pathname).toBe('/v27.0/me');
    expect(url.toString()).not.toContain(TOKEN);
    expect(init.headers.authorization).toBe(`Bearer ${TOKEN}`);
  });

  it('returns the media list and asks for the requested limit', async () => {
    const fetchImpl = vi.fn(() => json({ data: [{ id: 'a' }] }));
    const media = await client(fetchImpl).getRecentMedia(TOKEN, { limit: 5 });

    expect(media).toEqual([{ id: 'a' }]);
    expect(fetchImpl.mock.calls[0][0].searchParams.get('limit')).toBe('5');
  });

  it.each([
    [400, 401],
    [403, 401],
    [429, 429],
    [500, 502],
  ])('maps Instagram HTTP %i to %i', async (upstream, expected) => {
    const fetchImpl = () =>
      json({ error: { message: 'secret detail' } }, upstream);
    await expect(client(fetchImpl).getUserProfile(TOKEN)).rejects.toMatchObject(
      {
        status: expected,
      },
    );
  });

  it('maps a network failure or timeout to 504 without leaking the cause', async () => {
    const fetchImpl = () =>
      Promise.reject(new Error('connect ECONNREFUSED 10.0.0.1'));
    await expect(client(fetchImpl).getUserProfile(TOKEN)).rejects.toMatchObject(
      {
        status: 504,
        message: 'Instagram did not respond in time',
      },
    );
  });
});
