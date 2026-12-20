# Personal App

- Use Node 24 and the pnpm version in `package.json`. Run `pnpm dev` and
  `pnpm build` from the repository root. The app lives in `apps/website`.
- Build UI in Solid with TanStack file routes under `src/routes/`. Keep phone
  logging quick and give laptop planning views room for detail. Keep
  `src/routeTree.gen.ts` and `convex/_generated/` under version control and
  regenerate them through Vite and Convex.
- Before changing Convex code, read
  `apps/website/node_modules/convex/docs/what-to-use-when.md` and the relevant
  version-matched guide. Validate function arguments and call `requireOwner(ctx)`
  in client-facing functions that access private data. Preserve compatibility
  with stored records when changing the schema.
- Clerk handles Google sign-in and Convex verifies the Clerk token and owner.
  Keep deploy keys and private data out of client environment variables and
  analytics payloads. See [README.md](README.md) for setup.
- Netlify previews share the development Convex deployment. Run backend tests
  against development or a local backend. Production deploys through Netlify.
