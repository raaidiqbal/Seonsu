# Google account activation

- Keep anonymous sample sessions enabled alongside verified Google accounts. The Google web client and secret are runtime Worker secrets managed in the account owner’s Google Cloud and Cloudflare dashboards.
- Reuse authorization-code OIDC with S256 PKCE, nonce, signed ID token checks, and opaque revocable sessions. Make callback messages generic, rotate the session on successful sign-in, and keep Google access tokens out of D1.
- New programs created by Google accounts are explicitly fictional sample programs. Add a `sample_data` column so historical signed-in programs remain read-only until clinical review. Existing guest programs remain usable. Guest data stays with the guest identity when switching accounts; the signed-in account has its own plan.
- Expose sign-in, account identity, and sign-out on intake and active dashboards. Tell visitors when Google is unavailable. Keep clinical enrollment gated.
- Verify both configured OAuth redirect behavior and unconfigured guest behavior. A real authorization-code exchange requires the owner’s registered client and a test Google account.
