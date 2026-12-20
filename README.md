# Personal App

A private app for planning on a laptop and logging on a phone. The starter
provides Clerk sign-in, an owner-only Convex access check, and backend functions
for meals, ingredients, pantry storage, and tasks. The frontend uses Solid,
TanStack Router, and Vite.

## Local development

Use Node 24 and pnpm 11.5.0. From the repository root, install dependencies
and create the local env file if it doesn't exist yet.

```sh
pnpm install --frozen-lockfile
test -f apps/website/.env.local || cp apps/website/.env.example apps/website/.env.local
```

Set `VITE_CLERK_PUBLISHABLE_KEY` in `apps/website/.env.local` to the Clerk
development instance's publishable key. Run `pnpm dev` to start Vite and sync
Convex functions. Select the existing development deployment
`nautical-okapi-910` if prompted. Convex writes the deployment and client URL
to the local env file. Open the URL Vite prints.

In the corresponding Clerk instance, enable the Convex integration and
configure Google as the only sign-in method. Set these variables on the Convex
development deployment:

| Variable | Value |
| --- | --- |
| `CLERK_JWT_ISSUER_DOMAIN` | Clerk Frontend API URL for that instance |
| `CLERK_OWNER_USER_ID` | Your user ID in that Clerk instance |

Sign in with your Google account and confirm the app shows **Connected to
Convex**. Optionally set `VITE_POSTHOG_KEY` and `VITE_POSTHOG_HOST` to send
sign-in and sign-out activity to PostHog.

## Project layout

- `apps/website/src/routes/` contains the file-based Solid routes.
- `apps/website/convex/` contains the schema, backend functions, and owner check.
- `netlify.toml` configures the build and client-side routing fallback.

Run `pnpm build` from the root to build the frontend and check TypeScript.

## Netlify

| Context | Convex backend | Netlify build settings |
| --- | --- | --- |
| Deploy Preview | Shared development deployment `nautical-okapi-910`. Writes from previews change development data. | Set `VITE_CLERK_PUBLISHABLE_KEY` to the matching development key. The repository config supplies the Convex URL. |
| Production | Deployment `sincere-greyhound-727` | Set `CONVEX_DEPLOY_KEY` for that deployment and `VITE_CLERK_PUBLISHABLE_KEY` for the Clerk instance used in production. The build deploys Convex and supplies the Convex URL. |

Set the issuer and owner ID on the **Convex deployment** for each context.
Keep deploy keys in Netlify and local configuration in `.env.local`. Netlify
builds from the repository root and publishes `apps/website/dist`.
