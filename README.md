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

The versioned `/api/v1` surface exposes recovery snapshots, check-ins, exercise completion, milestone completion, phase advancement, and health status. Route handlers validate payloads and user identity before repository operations. The repository owns idempotent upserts, authorization scoping, progression enforcement, seed creation, and append-only audit events.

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

The production Worker keeps `AUTH_MODE=demo` only until its Google credentials
are configured. To activate real sign-in, create a Google OAuth **Web
application** with this authorized redirect URI:

```text
https://seonsu.iqbalm-963.workers.dev/api/auth/callback/google
```

Add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` as encrypted Worker secrets,
then change `AUTH_MODE` to `oauth`. Never commit either credential. Google ID
tokens are verified against Google's rotating JWKS; opaque session tokens are
hashed before D1 storage, expire after seven days, and are revoked on logout.

## Product state

The current release supports one adult lateral-ankle-sprain pathway for basketball. It is intentionally narrow so the protocol and safety model remain inspectable. Additional injuries should be added only after content review and protocol versioning decisions.
