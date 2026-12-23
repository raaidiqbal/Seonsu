# Jeremy prototype integration

- Preserve the deployed landing page and existing D1 program data. Add Jeremy's seven draft protocols and sport bridge mappings as a new immutable version; retain the legacy ankle protocol for existing assignments.
- Replace shared public demo identity with short-lived per-browser database sessions. New sessions start without a plan, and are labeled sample-data-only. Google session handling remains intact. Real enrollment is gated pending clinical review.
- Move onboarding and every write to authenticated server routes. Keep the existing normalized check-in, exercise, milestone and audit tables. Persist age band, body area, severity and duration on the program. Apply an additive migration.
- The server resolves the program's stored protocol version, rejects unsupported intake and unsafe progression, validates dates, and uses the expected phase and conditional updates to prevent repeat advances.
- User interface follows Jeremy's layout, questionnaire, evidence labels, daily session, plan, progress, streak and report. Allow viewing future phases but lock writes. Social features beyond streaks remain roadmap work.
- Build, type-check, lint, run domain and backend smoke checks locally; push canonical GitHub main and verify the Cloudflare deployment publicly.
