# 0001. Port from the Instagram Basic Display API to the Instagram API with Instagram Login

- Status: Accepted
- Date: 2026-12-09

## Context

The 2021 version used the Instagram Basic Display API for personal accounts. Meta shut that API down on December 4, 2024, so the project no longer worked.

## Decision

Talk to the Instagram API with Instagram Login (`graph.instagram.com`). `src/instagram.js` is the only module that knows Instagram: it builds the versioned URL (`INSTAGRAM_API_URL`, `INSTAGRAM_API_VERSION`), aborts after `INSTAGRAM_TIMEOUT_MS` and maps failures to safe errors. The API was rewritten on ESM with Express 5.

## Consequences

- Only Business and Creator accounts can be read; personal accounts cannot be read by any official API anymore.
- Callers need a Meta app of type Business and a user access token for such an account.
- The Instagram calls are covered by tests against mocked HTTP only; the project was not run against the real service during the modernization.
- Adapting to future Instagram API changes should stay inside `src/instagram.js`.
