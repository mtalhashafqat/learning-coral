# Web app (`apps/web`)

Next.js 16 with Cache Components, the shared design system (`@lc/ui`) and Supabase Auth.

## Structure

| Path                            | What it is                                                        |
| ------------------------------- | ----------------------------------------------------------------- |
| `src/proxy.ts`                  | Runs first: tenant from subdomain, session refresh, sign-in wall  |
| `src/app/(auth)/`               | Sign in, sign up, forgot password, check email, and their actions |
| `src/app/(app)/`                | Signed-in pages (home, change password) in the app shell          |
| `src/app/(public)/`             | Pages for everyone in the app shell: invitations, cookie notice   |
| `src/app/auth/confirm/`         | Where email links land (confirm sign-up, reset password)          |
| `src/components/shell/`         | Header, navigation, user menu, theme switch, footer               |
| `src/components/forms/`         | `TextField`, `SubmitButton`, `FormMessage`: every form uses these |
| `src/lib/supabase/`             | Server and proxy clients, generated database types                |
| `src/lib/auth/`                 | `getCurrentUser()` / `requireUser()`, route rules, invite cookie  |
| `src/lib/validation/`           | Zod schemas; their messages are translation keys                  |
| `src/i18n/`, `messages/en.json` | Languages and all user-facing text                                |

## Rules

- **No hard-coded text.** Every string a person sees lives in `messages/<locale>.json` and is read
  with `useTranslations` / `getTranslations`. Keys are type-checked.
- **Right to left ready.** `<html dir>` follows the locale. Use logical classes (`ms-`, `pe-`,
  `start-`, `text-start`), never `ml-`, `pr-`, `left-`, `text-left`.
- **Auth checks on the server.** The proxy's redirect is only a first pass. Every signed-in page
  calls `requireUser()`; data is read with the user's own Supabase client, so row-level security
  applies. The app holds no service-role key.
- **Forms:** a zod schema in `src/lib/validation`, a Server Action that calls `parseForm()` and
  returns a `FormState`, and a client form using `useActionState` with `TextField`,
  `SubmitButton` and `FormMessage`. Actions validate everything again on the server and never
  pass Supabase's own error text to the page.
- **Cache Components:** anything that reads cookies, headers or the clock renders at request
  time inside a `<Suspense>` boundary (or under a `loading.tsx`).
- **Tests:** `pnpm --filter @lc/web test` (Vitest, Testing Library, axe-core for accessibility).

## Tenants (subdomains)

`greenfield.learningcoral.com` opens the app for the institution with slug `greenfield`. The proxy
reads the subdomain (when `NEXT_PUBLIC_ROOT_DOMAIN` is set), drops any `x-lc-tenant` header a
browser sends, and sets its own. Pages then show that institution only if the person is a member;
otherwise they see "You don't have access here". Signed-out visitors see the normal sign-in page,
so nobody can find out which schools exist.

`*.vercel.app` has no wildcard subdomains, so tenants stay off there until a custom domain is
added. Sessions are per subdomain for now (host-only cookies); sharing one sign-in across all
subdomains is a later step.

## Invitations

Links look like `https://<app>/invite#<token>`. The part after `#` never reaches a server, so
tokens stay out of logs. The page moves the token into the `lc_invite` cookie (httpOnly, one
hour), removes it from the address bar, and the person signs in or signs up (confirming their
email on the way) and then accepts. Sending the emails is not built yet.

## Cookies and consent (GDPR)

The app sets only strictly necessary cookies: the Supabase session, `lc_invite` and
`lc_consent`. The theme is kept in `localStorage`. The consent banner still asks first, with
"Essential only" and "Allow optional cookies" equally easy, so any optional category added later
(analytics) stays off by default. `useConsent()` tells code whether a category is allowed.
"Cookie settings" in the footer reopens it, and `/cookies` lists everything stored. Keep that
page in step with the code.

## Hosted Supabase Auth settings

The Supabase MCP can't change these, so they're set in the dashboard
(Authentication section of project `ysxxxuregjdqpfkogjrc`):

1. **URL Configuration:** Site URL `https://learning-coral-web.vercel.app`. Redirect URLs:
   `https://learning-coral-web.vercel.app/**` and `http://localhost:3000/**`.
2. **Sign In / Providers → Email:** Email provider on, "Confirm email" on, "Secure password
   change" on. Minimum password length 10, "Lowercase, uppercase letters and digits".
3. **Emails → Templates:** paste the bodies of `supabase/templates/confirmation.html` ("Confirm
   sign up"), `recovery.html` ("Reset password") and `email_change.html` ("Change email
   address"), with the subjects from `supabase/config.jsonc`.
4. **Rate limits / SMTP:** the built-in sender is for testing only (a few emails an hour). Add
   custom SMTP (in the EU, for GDPR) before real users sign up.
