# Personal App

Solid, TanStack Router, Vite, Convex, Clerk, and PostHog.

## Local development

Use Node 22.12 or newer and install dependencies from the repository root with
`pnpm install`. Copy `.env.example` to `.env.local` if you don't already have
local configuration. Reuse your Clerk publishable key and optional PostHog key
and host. Run `pnpm --filter website dev:full` from the root to start Vite and
sync functions to the configured Convex development deployment.

Enable the **convex** JWT template in Clerk. Set these variables in the Convex
dashboard for each deployment you use:

- `CLERK_JWT_ISSUER_DOMAIN` — the Clerk Frontend API URL from the JWT template.
- `CLERK_OWNER_USER_ID` — the Clerk user ID allowed to access this personal app.

Use the issuer and user ID from the same Clerk instance as the frontend key.
Existing Convex records are shared only with that configured owner. PostHog is
optional and tracks app opens by Clerk user ID. Session replay and autocapture
are disabled.

## Netlify

Use the repository root as the Netlify base. The root `netlify.toml` deploys
Convex and builds the frontend, with an SPA rewrite for direct route visits.

Set `CONVEX_DEPLOY_KEY` and `VITE_CLERK_PUBLISHABLE_KEY` in Netlify for the
production context. Optionally set `VITE_POSTHOG_KEY` and `VITE_POSTHOG_HOST`.
Use a separate Convex preview deploy key for Deploy Previews and set the
matching Clerk values for those contexts. Convex supplies `VITE_CONVEX_URL`
during the build. Configure the two Clerk variables above on the corresponding
Convex deployment and register the Netlify domain with your Clerk instance.
