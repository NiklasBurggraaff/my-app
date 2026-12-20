# Personal App

Solid, TanStack Router, Vite, Convex, Clerk, and PostHog.

## Local development

Use Node 22.12 or newer and install dependencies from the repository root with
`pnpm install`. Copy `.env.example` to `.env.local` if you don't already have
local configuration. Reuse your Clerk publishable key and optional PostHog key
and host. Run `pnpm --filter website dev:full` from the root to start Vite and
sync functions to the configured Convex development deployment.

Activate the **Convex integration** in Clerk. The app uses the Clerk session token
when its audience is `convex` and supports the legacy `convex` JWT template.
Set these variables in the Convex dashboard for each deployment you use:

- `CLERK_JWT_ISSUER_DOMAIN` — the Clerk Frontend API URL from the Convex integration.
- `CLERK_OWNER_USER_ID` — the Clerk user ID allowed to access this personal app.

Use the issuer and user ID from the same Clerk instance as the frontend key.
Existing Convex records are shared only with that configured owner. PostHog is
optional and tracks app opens by Clerk user ID. Session replay and autocapture
are disabled.

## Netlify

Use the repository root as the Netlify base. The root `netlify.toml` builds the
frontend and configures an SPA rewrite for direct route visits.

Deploy Previews use the existing Convex development deployment at
`https://nautical-okapi-910.convex.cloud`. Set `VITE_CLERK_PUBLISHABLE_KEY`
to the matching development Clerk key in the Deploy Previews context. Previews
share development data and functions. Use `convex dev` to sync backend changes
to that deployment.

For production, set `CONVEX_DEPLOY_KEY` and the production
`VITE_CLERK_PUBLISHABLE_KEY` in Netlify. The production build deploys Convex,
which supplies `VITE_CONVEX_URL` to Vite. Configure the Clerk issuer and owner
on that Convex deployment and register the live domain with Clerk.

Optionally set `VITE_POSTHOG_KEY` and `VITE_POSTHOG_HOST` for either context.
