# instagram-api-nodejs

A small Node.js (Express) API that reads the profile and the recent media of an Instagram account and returns them as JSON.
It is the backend of [instagram-viewer-react](https://github.com/pcmnac/instagram-viewer-react), which pastes a token and shows the
photos.

> **Upstream status (checked December 2026).** The original version of this project targeted the Instagram _Basic Display API_
> (personal accounts), which Meta shut down on December 4, 2024. The API now talks to the
> [Instagram API with Instagram Login](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login)
> (`graph.instagram.com`), which only serves **Business and Creator** accounts. Personal accounts can no longer be read by any
> official API. You need a Meta app of type Business and a user access token for such an account. The Instagram calls are
> covered by tests against mocked HTTP only; this project was not run against the real service during the 2026 modernization.

## Requirements

- Node.js >= 22 and npm
- An Instagram user access token of a Business or Creator account (see the link above to create one)

## Install and run

```sh
npm ci
cp .env.example .env     # optional, every variable has a default
node --env-file=.env src/server.js   # or: npm start
```

```sh
curl -s localhost:5000/api/user?limit=10 -H "Authorization: Bearer $INSTAGRAM_TOKEN"
```

## API

| Route                       | Description                                                                                                                                                                                                                    |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /api/user?limit=1..50` | Needs `Authorization: Bearer <token>`. Returns `{ profile: {id, username, account_type, media_count}, media: [{id, username, caption, media_type, media_url, permalink, thumbnail_url, timestamp}] }`. `limit` defaults to 25. |
| `GET /healthz`              | `{ "status": "ok" }`                                                                                                                                                                                                           |

Errors are JSON `{ "error": "..." }`: `400` bad `limit`, `401` missing/invalid token or token rejected by Instagram, `429` rate limited
(this API or Instagram), `502`/`504` Instagram failed or timed out, `500` anything unexpected (details are only logged, never sent).

## Configuration

All through environment variables, validated at start (the process exits with a clear message when one is invalid). See
[.env.example](./.env.example): `PORT`, `CORS_ORIGINS` (allowlist, no wildcard), `INSTAGRAM_API_URL`, `INSTAGRAM_API_VERSION`,
`INSTAGRAM_TIMEOUT_MS`, `RATE_LIMIT_PER_MINUTE`. The server holds no Instagram credential: each request brings its own token.

## Scripts

| Script                                    | What                                           |
| ----------------------------------------- | ---------------------------------------------- |
| `npm start`                               | start the server                               |
| `npm run lint`                            | ESLint 9 (flat config)                         |
| `npm run format` / `npm run format:check` | Prettier                                       |
| `npm test`                                | Vitest (Instagram adapter, HTTP layer, config) |
| `npm run check`                           | lint + format check + tests (what CI runs)     |

## Layout and decisions

- `src/instagram.js`: the only module that knows Instagram. It builds the versioned URL, sends the token in the `Authorization` header
  (never in the URL, so it does not end up in access logs), aborts after a timeout and maps failures to safe errors.
- `src/app.js`: Express app with helmet, CORS allowlist, rate limit, 1 kB body limit, token and `limit` validation, masked errors.
- `src/config.js`: environment parsing. `src/server.js`: startup and graceful shutdown (SIGINT/SIGTERM).
- Breaking change from the 2021 version: the token is no longer accepted as the `?token=` query parameter.

## Supply-chain protections

- **No dependency install scripts.** `ignore-scripts=true` in `.npmrc`; nothing here needs one.
- **Exact versions, no ranges.** `save-exact=true`; every `dependencies`/`devDependencies` entry is exact. The lockfile is committed and CI installs with `npm ci`.
- **3-day quarantine.** `min-release-age=3` (days) in `.npmrc`: npm refuses versions published less than 3 days ago.
- **Engines enforced.** `engine-strict=true` with `"engines": {"node": ">=22.0.0"}`; `packageManager` pins the npm version.
- **GitHub Actions pinned by SHA** (`uses: owner/repo@<sha> # vX.Y.Z`), `contents: read` permissions, CodeQL and dependency review on pull requests.
- **Dependabot** (`.github/dependabot.yml`) bumps everything weekly with a 3-day cooldown.
- `npm audit` runs in CI and fails on high or critical advisories (`audit-level=high`).

## Documentation

[AGENTS.md](./AGENTS.md) (guide for coding agents), [docs/adr](./docs/adr/README.md) (decision records) and [CONTRIBUTING.md](./CONTRIBUTING.md).

## Security

See [SECURITY.md](./SECURITY.md).

## License

MIT, see [LICENSE](./LICENSE).
