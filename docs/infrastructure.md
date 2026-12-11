# Infrastructure

## Source code

- Primary repository: `github.com/mtalhashafqat/learning-coral`. All work happens here.
- Mirrors: `github.com/intravar/learning-coral`, and optionally Bitbucket. The `Mirror` workflow
  pushes every branch, tag and deletion to them after each push. Never commit to a mirror directly.
  - intravar: needs the `INTRAVAR_DEPLOY_KEY` secret (private half of a write-enabled deploy key
    added to the intravar repository).
  - Bitbucket: add the `BITBUCKET_DEPLOY_KEY` secret and the `BITBUCKET_REPO` variable
    (`workspace/repo`).

## Environments

| Environment | Git branch    | Vercel                                                                        | Supabase                             |
| ----------- | ------------- | ----------------------------------------------------------------------------- | ------------------------------------ |
| Dev         | `development` | `learning-coral-web`, `learning-coral-site` (production branch `development`) | project `learning-coral` (Frankfurt) |
| Production  | `main`        | Later: new projects on the real domain                                        | Later: a separate production project |

Feature branches get Vercel preview deployments. Dev data is test data only: never copy real
personal data into the dev database (GDPR).

## Hosting

| Service  | What                                        | Region                        |
| -------- | ------------------------------------------- | ----------------------------- |
| Vercel   | `apps/web` (project `learning-coral-web`)   | Functions in fra1 (Frankfurt) |
| Vercel   | `apps/site` (project `learning-coral-site`) | Functions in fra1 (Frankfurt) |
| Vercel   | `apps/id` (project `learning-coral-id`)     | Functions in fra1 (Frankfurt) |
| Supabase | Postgres, Auth, Storage                     | eu-central-1 (Frankfurt)      |
| Expo/EAS | Mobile builds (later)                       | –                             |

Deployments are behind Vercel Authentication (only team members can open them) until we add custom domains.

Vercel Hobby is fine while building. Before Learning Coral is used commercially, move to Vercel Pro
(Hobby is for non-commercial use) and Supabase Pro (backups, no auto-pausing).

## Environment variables

Public values only in the apps; see each app's `.env.example`. Secret keys (Supabase secret key,
email provider, payment providers) will only ever be set as server-side env vars in Vercel.

## Database changes

Every schema change is a migration in `supabase/migrations`, tested locally (`supabase start`,
`supabase test db`) and in CI. The Supabase GitHub integration applies migrations to the dev
project when they merge into `development` (its production branch setting is `development`).
Never edit the hosted schema by hand.
