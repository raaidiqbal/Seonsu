# Seonsu 선수

Seonsu is a full-stack return-to-sport recovery platform for recreational athletes. It combines a versioned protocol, deterministic safety and progression rules, authenticated user ownership, and durable longitudinal tracking.

> Educational prototype only. It is not a diagnostic tool, medical device, or substitute for professional care. Protocol content requires clinician review before real-world use.

## Architecture

- **Frontend:** React 19, TypeScript, Vinext, Tailwind CSS, Shadcn primitives
- **Runtime:** Cloudflare Workers-compatible server rendering and API routes
- **Persistence:** Cloudflare D1 (SQLite) with Drizzle ORM and versioned migrations
- **Validation:** Zod schemas at all API write boundaries
- **Identity:** server-verified OpenAI Sites user headers; records are scoped by stable user ID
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
npm start
```

## Product state

The current release supports one adult lateral-ankle-sprain pathway for basketball. It is intentionally narrow so the protocol and safety model remain inspectable. Additional injuries should be added only after content review and protocol versioning decisions.
