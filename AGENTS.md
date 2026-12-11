# Learning Coral: notes for coding agents

- Monorepo: pnpm workspaces + Turborepo. Apps in `apps/` (web, id, site, mobile), shared code in `packages/`.
- Each app has its own `AGENTS.md` with framework rules (Next.js 16, Expo SDK 58). Read it before
  editing that app; these frameworks changed a lot, so check the bundled docs, not memory.
- Core pillars for every change: security, scalability, stability, compliance (GDPR). Follow
  [SECURITY.md](SECURITY.md).
- Never commit secrets or real `.env` files. Never weaken RLS or grant tables to `anon` casually.
- Before finishing: `pnpm format:check && pnpm turbo run lint typecheck test build`.
- Database changes only through migrations in `supabase/migrations`.
- Branch flow ([CONTRIBUTING.md](CONTRIBUTING.md)): branch features from `main`, PR into
  `development` (auto-merges after CI, merge commits only), release with a second PR from the
  same branch into `main`. Only the owner merges into `main`. Never merge `development` into a
  feature branch.
