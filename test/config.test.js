import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';

describe('loadConfig', () => {
  it('has safe defaults', () => {
    const config = loadConfig({});
    expect(config).toMatchObject({
      port: 5000,
      instagramUrl: 'https://graph.instagram.com',
      instagramVersion: 'v27.0',
      corsOrigins: ['http://localhost:5173'],
    });
  });

  it.each([
    { PORT: 'x' },
    { INSTAGRAM_API_VERSION: '27' },
    { INSTAGRAM_API_URL: 'nope' },
  ])('fails fast on invalid %o', (env) => {
    expect(() => loadConfig(env)).toThrow();
  });
});
