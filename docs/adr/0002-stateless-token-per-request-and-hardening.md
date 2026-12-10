# 0002. Token per request in a header, no server-side credential, hardened HTTP layer

- Status: Accepted
- Date: 2026-12-09

## Context

The 2021 version took the Instagram token as a `?token=` query parameter, which ends up in access logs and browser history.

## Decision

- The server holds no Instagram credential. Each request to `GET /api/user` brings its own token in `Authorization: Bearer <token>`, and the token is forwarded to Instagram in a header, never in a URL.
- `src/app.js` uses helmet, a CORS allowlist (`CORS_ORIGINS`, no wildcard), a rate limiter (`RATE_LIMIT_PER_MINUTE`), a 1 kB body limit, and validation of the token and `limit` (1 to 50, default 25).
- Errors are JSON `{ "error": "..." }` with specific statuses; unexpected errors return 500 and details are only logged.
- `src/config.js` validates the environment at start and the process exits with a clear message when a variable is invalid.

## Consequences

- Breaking change: the `?token=` query parameter is no longer accepted. The viewer app must send the header.
- Browser clients on other origins must be added to `CORS_ORIGINS`.
- The API cannot cache or refresh tokens for callers.
