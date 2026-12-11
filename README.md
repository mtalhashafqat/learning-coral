# Learning Coral

One platform for schools, colleges and universities: admins, teachers, students and parents.

## What's in this repository

| Path              | What it is                                        | Runs on         |
| ----------------- | ------------------------------------------------- | --------------- |
| `apps/web`        | The school app and owner onboarding (Next.js)     | Vercel          |
| `apps/id`         | Sign-in, sign-up and account pages (Next.js)      | Vercel          |
| `apps/site`       | The public website about Learning Coral (Next.js) | Vercel          |
| `apps/mobile`     | The mobile app for iOS and Android (Expo)         | App Store, Play |
| `packages/core`   | Code shared by the Next.js apps (auth, forms)     | –               |
| `packages/ui`     | The design system (shadcn/ui)                     | –               |
| `packages/config` | Shared TypeScript settings and security headers   | –               |
| `supabase`        | Database migrations and local Supabase settings   | Supabase (EU)   |

## Getting started

Requirements: Node 22+, pnpm 12 (`corepack enable`), and Docker for the local database.

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local
cp apps/id/.env.example apps/id/.env.local
pnpm dev:id       # http://id.localhost:3002
pnpm dev:web      # http://onboarding.localhost:3000, http://<slug>.localhost:3000
pnpm dev:site     # http://localhost:3001
pnpm dev:mobile   # Expo dev server
```

Checks: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm format:check`.

See [docs/infrastructure.md](docs/infrastructure.md) for hosting, environments and mirrors, and
[SECURITY.md](SECURITY.md) for how we handle security and personal data.
