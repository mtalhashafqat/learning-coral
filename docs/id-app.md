# Sign-in app (`apps/id`)

`id.<domain>` holds everything about a person's account: sign up, sign in, email confirmation,
password reset, invitations and the account page (their institutions, change password, sign out
everywhere). It is a separate Next.js app and Vercel project, so sign-in keeps working when the
web app has a problem, and it is the only app that holds a Supabase secret key.

## Structure

| Path                             | What it is                                                                       |
| -------------------------------- | -------------------------------------------------------------------------------- |
| `src/proxy.ts`                   | Session refresh; signed-out visitors to sign-in, signed-in ones on               |
| `src/app/(auth)/`                | Sign in, sign up, forgot password, check email, invitations                      |
| `src/app/(account)/`             | Account page, change password, cookie notice                                     |
| `src/app/auth/callback/`         | Where Supabase's email links land (confirm sign-up, reset password)              |
| `src/app/auth/confirm/`          | For our own email templates later (token-hash links)                             |
| `src/app/(auth)/link/`           | "This link didn't work": expired, used, other browser, invalid; new link         |
| `src/lib/auth-errors.ts`         | Every Supabase Auth error code mapped to our own message                         |
| `src/app/continue/`              | Sends a signed-in person on: invitation, last active institution, or Get started |
| `src/app/(account)/get-started/` | No institution yet: join by invitation, or set up a new institution (onboarding) |
| `src/app/handoff/`               | Signs a person in to a web app address (see below)                               |
| `src/app/sign-out/`              | Signs out everywhere (every institution and device)                              |
| `src/lib/admin.ts`               | The only Supabase client with the secret key (server only)                       |

## Email links

Emails are Supabase's own (custom templates need custom SMTP). A link opens Supabase, which
checks it and sends the browser to `/auth/callback?flow=signup|recovery`:

- **Sign-up confirmed:** the person lands on sign-in with "Your email is confirmed. Sign in to
  continue." Everyone signs in once after confirming (M's choice: it feels finished), so it also
  works when the link is opened on another device.
- **Password reset:** the one-time code is exchanged for a session in this browser, then
  `/password`. Opened in another browser, the code can't be used ("Open the link in the same
  browser").
- **Problems** (`error_code` in the query, or after `#`, which only the browser sees): `/link`
  explains which (expired or already used, other browser, suspended account, invalid) and offers
  a new link.

"Resend email" (60 s cooldown) sits on the check-email page, under the sign-in error "Please
confirm your email first" and on `/link`. It answers the same whether or not the account
exists. Signing up again with an unconfirmed email sends a new link on purpose.

## Where people go

- After sign-in: `/continue` picks a pending invitation first, then the
  last institution the person used (`my_home_institution()`), and `/get-started` when they have
  none. Get started explains that people join through their institution's invitation (the role
  comes from it; nobody picks their own) and offers onboarding only to someone setting up a new
  institution, who becomes its owner. Join codes come later, with admissions.
- A signed-in person who opens sign-in or sign-up goes straight on (to `next`, or `/continue`).
- `/` is the account page.

## Handoff: signing in to the web app

Each app has its own session cookie on its own host; nothing is shared across subdomains. When
the web app (`<slug>.<domain>` or `onboarding.<domain>`) sees a visitor without a session:

1. It makes a random `state`, stores it in a short-lived httpOnly cookie on its own host
   (path `/auth/handoff`, 10 minutes) and sends the browser to
   `id.<domain>/handoff?return_to=<page>&state=<state>`.
2. id checks that `return_to` is a web app address (`isWebAppUrl`: same scheme and port, a
   valid slug or `onboarding` under the web domain; anything else is refused). If the person isn't
   signed in at id, they sign in first and come back to the same handoff URL.
3. id creates a one-time sign-in code for that person with the secret key
   (`auth.admin.generateLink`, magic link type: single use, short-lived, never emailed) and
   redirects to `<return_to origin>/auth/handoff?code=…&state=…&next=<path>`.
4. The web app checks that `state` matches its cookie (so nobody can push their own session
   into someone else's browser), ends any session it already had, exchanges the code with
   `verifyOtp` and opens `next` (a path on the same host only).

**id is the source of truth for who is signed in.** Every link and redirect from id into the
web app carries `?lc_sync=1` (`withSignInSync`). The web app then runs the handoff even when
it already has a session, and drops the parameter from the address. So after someone switches
accounts at id, the web app follows instead of keeping the old account's session.

Sign out in the web app ends its session, then calls id's `/sign-out`, which revokes every
session of the account. Every app's proxy (shared `updateSession` in `@lc/core`) asks the
database on each request whether its session still exists (`public.session_is_active()`: session
not ended or past its time limit, account not banned or deleted). So a session ended anywhere
(sign out, sign out everywhere, a suspended account) stops working on its next request in every
app and on every device, not when its access token expires. If the check can't be answered, the
request is treated as signed out (fail closed) but the cookies are kept.

Redirects in this app are built from `NEXT_PUBLIC_ID_URL`, never from the request's Host header.
Server Actions that lead to a route handler or another app finish with a full page load
(`FormState.redirectTo` + `useRedirectingForm`, which also keeps the form filled in and disabled
until the next page opens), because `redirect()` in an action fetches the target in the
background.

## Environment variables

| Name                                   | Where       | Notes                                                                      |
| -------------------------------------- | ----------- | -------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | id, web     | Public                                                                     |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | id, web     | Public                                                                     |
| `NEXT_PUBLIC_ID_URL`                   | id, web     | e.g. `https://id.learningcoral.com`                                        |
| `NEXT_PUBLIC_WEB_URL`                  | id, web     | e.g. `https://learningcoral.com` (institutions are subdomains of its host) |
| `NEXT_PUBLIC_TENANT_MODE`              | id, web     | `subdomain`, or `query` on `*.vercel.app`                                  |
| `SUPABASE_SECRET_KEY`                  | **id only** | Secret. Server only, never `NEXT_PUBLIC_`                                  |

On `*.vercel.app` (no wildcard subdomains) the web app runs in `query` mode: institutions open as
`?tenant=<slug>` (remembered in the `lc_tenant` cookie) and onboarding at `/onboarding`.

## Local development

```bash
supabase start                          # Auth site URL is http://id.localhost:3002
cp apps/id/.env.example apps/id/.env.local    # SUPABASE_SECRET_KEY from `supabase status`
cp apps/web/.env.example apps/web/.env.local
pnpm dev:id    # http://id.localhost:3002
pnpm dev:web   # http://<slug>.localhost:3000, onboarding at http://onboarding.localhost:3000
```

## Hosted Supabase Auth settings

Set in the dashboard (Authentication section of the project), because the MCP can't:

1. **URL Configuration:** Site URL = the id app (dev: `https://learning-coral-id.vercel.app`).
   Redirect URLs: the id app with `/**`, plus `http://id.localhost:3002/**`.
2. **Sign In / Providers → Email:** Email provider on, "Confirm email" on, "Secure password
   change" on. Minimum password length 10, "Lowercase, uppercase letters and digits".
3. **Emails → Templates:** keep Supabase's defaults for now (editing needs custom SMTP). Once
   SMTP is set up, paste `supabase/templates/*.html` with the subjects from
   `supabase/config.jsonc` (commented out there) and turn them on locally too; their links land
   on `/auth/confirm`.
4. **API Keys:** create a secret key named `id-app` and store it only as `SUPABASE_SECRET_KEY` in
   the id Vercel project.
5. **Rate limits / SMTP:** the built-in sender is for testing only. Add custom SMTP (in the EU,
   for GDPR) before real users sign up.
