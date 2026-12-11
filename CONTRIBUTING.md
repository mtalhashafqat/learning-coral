# Contributing: branches and releases

Learning Coral has two long-lived branches:

| Branch        | What it is                                            | Deploys to                                          |
| ------------- | ----------------------------------------------------- | --------------------------------------------------- |
| `development` | Integration and testing. Everything lands here first. | Vercel dev deployments and the dev Supabase project |
| `main`        | Production. Only deployment-ready features.           | Production (set up later, with the real domain)     |

Both are protected: no deletion, no force pushes, no direct pushes, required checks must pass.
See [docs/branch-protection.md](docs/branch-protection.md).

## The flow

1. **Start every feature from `main`**, never from `development`:

   ```sh
   git fetch origin
   git switch -c feature/<name> origin/main
   ```

   A branch cut from `development` would carry other unreleased work with it, and could then not
   be released on its own.

2. **Open a PR from the feature branch into `development`.** It merges automatically once CI
   (`checks`, `database`, `secret-scan`) passes. The PR uses a merge commit, not squash, so the
   same commits can go to `main` later without duplicates. Vercel deploys `development`, and the
   Supabase integration applies its migrations to the dev database.

3. **Test on the dev deployments.** Fixes go on the same feature branch, in a new PR into
   `development` (the first one is already merged).

4. **Release:** when the feature is deployment-ready, open a second PR from the **same feature
   branch** into `main`. Only the owner approves and merges PRs into `main`. Features that are not
   ready simply stay in `development`.

5. **Sync after each release or hotfix:** open a PR from `main` into `development` so
   `development` stays a superset of `main`. This keeps future merges conflict-free.

Do not delete a feature branch until it has been merged into `main` (or dropped).

## Dependencies between features

A feature built on top of another unreleased feature cannot go to `main` alone. In that case:

- branch it from the other feature's branch instead of `main`,
- say so in both PR bodies: `Depends on: #<PR>` / `Required by: #<PR>`,
- release them together (or the base one first).

For larger cases we will add feature flags, so unfinished work can ship to `main` switched off.

## Conflicts with `development`

If a feature PR into `development` has conflicts, **do not** merge `development` into the feature
branch: that would pull unreleased work into it. Instead resolve on a throwaway branch:

```sh
git switch -c merge/<name> origin/development
git merge --no-ff feature/<name>   # resolve conflicts here
git push -u origin merge/<name>    # PR merge/<name> -> development
```

The feature branch stays clean and can still be released to `main` on its own.

## Database migrations

Migrations in `supabase/migrations` reach the dev database when they merge into `development`.
Keep them forward-only and independent where possible: a migration released to `main` without an
earlier one it relies on will fail. Note such ordering in the PR as a dependency.

## Before opening a PR

```sh
pnpm format:check && pnpm turbo run lint typecheck test build
```
