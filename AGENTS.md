# AGENTS.md

Small Express API (Node.js, ESM) that returns the profile and recent media of an Instagram Business or Creator account through the Instagram API with Instagram Login. Backend of [instagram-viewer-react](https://github.com/pcmnac/instagram-viewer-react). Details in [README.md](./README.md).

## Layout

- `src/instagram.js` the only module that knows Instagram (versioned URL, token in the `Authorization` header, timeout, safe errors).
- `src/app.js` Express app (helmet, CORS allowlist, rate limit, body limit, validation); `src/config.js` env parsing; `src/server.js` startup and graceful shutdown.
- `test/` Vitest: Instagram adapter, HTTP layer, config (mocked HTTP only).
- `.env.example` documents every variable; all are optional.
- `.github/workflows/` CI (`ci.yml`) and CodeQL (`codeql.yml`); `.github/dependabot.yml`.
- `docs/adr/` decision records.

## Commands

- `npm ci` install.
- `npm run check` lint, format check and tests (CI also runs `npm audit`). Run it before every PR.
- `npm run lint`, `npm run format` (writes), `npm test`.
- `npm start` start the server (port 5000 by default); stop it yourself when done.

## Conventions

- Every dependency is an exact version (no `^`, `~`, `*`). `.npmrc` has `save-exact`, `ignore-scripts=true`, `engine-strict`, `audit-level=high`, `min-release-age=3`.
- npm is the package manager (`packageManager` pins it).
- The server holds no Instagram credential; each request carries its own token in `Authorization: Bearer`. Never accept it in the URL.
- Configuration only through validated environment variables; CORS is an allowlist, no wildcard.
- Errors sent to clients are masked; details are only logged.
- GitHub Actions are pinned by full commit SHA with a `# vX.Y.Z` comment.
- Dependabot PRs use the `⬆️` commit prefix.

## Do not

- Do not loosen pins, add `^`/`~`, or switch to pnpm or yarn.
- Do not enable dependency lifecycle scripts.
- Do not commit tokens or `.env*`; do not log tokens.
- Do not add a wildcard CORS origin or accept the token as a query parameter.
- Do not call the real Instagram service from tests.
- Do not add deploy jobs or secrets to CI.
