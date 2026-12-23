# Seonsu 선수

Seonsu is a full-stack return-to-sport recovery platform for recreational athletes. It combines a versioned protocol, deterministic safety and progression rules, authenticated user ownership, and durable longitudinal tracking.

> Educational prototype only. It is not a diagnostic tool, medical device, or substitute for professional care. Protocol content requires clinician review before real-world use.

## Architecture

- **Frontend:** React 19, TypeScript, Vinext, Tailwind CSS, Shadcn primitives
- **Runtime:** Cloudflare Workers-compatible server rendering and API routes
- **Persistence:** Cloudflare D1 (SQLite) with Drizzle ORM and versioned migrations
- **Validation:** Zod schemas at all API write boundaries
- **Identity:** Google OpenID Connect, PKCE, verified ID tokens, and revocable D1-backed sessions
- **Testing:** Node test runner for deterministic safety, scoring, and progression rules
- **Agent interface:** WebMCP tools for read-only status and authenticated exercise completion

## Backend design

The versioned `/api/v1` surface exposes onboarding, recovery snapshots, check-ins, exercise completion, milestone completion, phase advancement, and health status. Route handlers validate payloads and user identity before repository operations. The repository owns idempotent onboarding, authorization scoping, immutable protocol lookup, conditional progression, and audit events.

The normalized database model contains users, recovery programs, daily check-ins, exercise completions, milestone completions, and audit events. Unique and query-specific indexes support the dashboard access patterns without redundant indexing.

## Commands

```bash
npm run typecheck
npm test
npm run db:generate
npm run build
npm run deploy
npm start
```

## Delivery

`main` is connected to Cloudflare Workers Builds. Cloudflare runs `npm run build`
and `npm run deploy`, applying versioned D1 migrations before publishing the
Worker. GitHub Actions independently runs type checking, domain tests, linting,
and a production build for every pull request and push to `main`.

The production Worker uses isolated, expiring browser sessions in `AUTH_MODE=demo`.
The public demo is for fictional sample data, and each visitor starts with an
empty program. Google accounts can save their own fictional sample plans across devices; historical non-sample recovery records remain read-only until clinical review.
To activate real sign-in, create a Google OAuth **Web
application** with this authorized redirect URI:

```text
https://seonsu.iqbalm-963.workers.dev/api/auth/callback/google
```

Add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` as encrypted Worker runtime secrets under the Worker’s Settings > Variables and Secrets. The guest demo and Google sign-in coexist in `AUTH_MODE=demo`. Never commit either credential. Google ID
tokens are verified against Google's rotating JWKS; opaque session tokens are
hashed before D1 storage, expire after seven days, and are revoked on logout.

## Product state

The current release integrates Jeremy's seven draft injury protocols, 23 phases,
88 exercises, and nine sport mappings. Each new program is pinned to protocol
version 2.0. Existing 1.0 ankle assignments keep their original exercises and
identifiers. Evidence classifications are supplied with the draft; they do not
imply medical endorsement. Streaks count logged days, including rest-day
check-ins. The social community is planned for a later release.

To smoke-test an isolated local Worker, apply local migrations, start the built
Worker (use the emulator-supported compatibility date if the installed runtime
requires it), then run:

```bash
node tests/worker-smoke.mjs http://127.0.0.1:8787
```
