# Web app (`apps/web`)

Next.js 16 with Cache Components, the shared design system (`@lc/ui`) and Supabase Auth.

## Structure

Sign-in, sign-up, invitations and the account page live in the separate id app
([id-app.md](id-app.md)). Code shared by both apps is in `packages/core` (`@lc/core`).

| Path                            | What it is                                                               |
| ------------------------------- | ------------------------------------------------------------------------ |
| `src/proxy.ts`                  | Runs first: institution or onboarding from the address, session, handoff |
| `src/app/(tenant)/`             | An institution's pages in the app shell                                  |
| `src/app/onboarding/`           | First-time setup for owners: create an institution                       |
| `src/app/auth/handoff/`         | Receives the one-time sign-in code from the id app                       |
| `src/components/shell/`         | Header, institution switcher, navigation, user menu                      |
| `src/i18n/`, `messages/en.json` | This app's text (shared text is in `packages/core/messages`)             |

Shared pieces in `@lc/core`: Supabase clients and types (`lib/supabase`), `getCurrentUser()` /
`requireUser()` (`lib/auth`), forms (`components/forms`, `lib/forms.ts`), zod schemas
(`lib/validation`), URLs between apps (`lib/urls.ts`), slug rules (`lib/slug.ts`), countries and
time zones, the consent banner and the cookie notice.

## Rules

- **No hard-coded text.** Every string a person sees lives in `messages/<locale>.json` and is read
  with `useTranslations` / `getTranslations`. Keys are type-checked.
- **Right to left ready.** `<html dir>` follows the locale. Use logical classes (`ms-`, `pe-`,
  `start-`, `text-start`), never `ml-`, `pr-`, `left-`, `text-left`.
- **Auth checks on the server.** The proxy's redirect is only a first pass. Every signed-in page
  calls `requireUser()`; data is read with the user's own Supabase client, so row-level security
  applies. The app holds no secret key (only the id app does).
- **Forms:** a zod schema in `@lc/core/lib/validation`, a Server Action that calls `parseForm()` and
  returns a `FormState`, and a client form using `useActionState` with `TextField`,
  `SubmitButton` and `FormMessage`. Actions validate everything again on the server and never
  pass Supabase's own error text to the page.
- **Cache Components:** anything that reads cookies, headers or the clock renders at request
  time inside a `<Suspense>` boundary (or under a `loading.tsx`).
- **Tests:** `pnpm --filter @lc/web test` (Vitest, Testing Library, axe-core for accessibility).

## Institutions (subdomains)

`greenfield.learningcoral.com` opens the institution with slug `greenfield`. The proxy reads the
subdomain of `NEXT_PUBLIC_WEB_URL`'s host, drops any `x-lc-tenant` header a browser sends, and
sets its own. Pages show the institution only if the person is a member; otherwise they see
"You don't have access here", the same as for an institution that doesn't exist. Visitors without a
session are signed in through the id app ([handoff](id-app.md#handoff-signing-in-to-the-web-app)).
The bare web address isn't an institution: it sends people to id's `/continue`. The header's switcher
lists the person's institutions. Opening an institution's page as a member makes it their last
active institution (`getCurrentInstitution()`, recorded after the response is sent), which is
where signing in takes them next time.

On `*.vercel.app` (`NEXT_PUBLIC_TENANT_MODE=query`) institutions open as `?tenant=<slug>`.

## Owner onboarding

`onboarding.<domain>` (or `/onboarding` in query mode) is where a signed-in person creates an
institution: name, type, country, time zone and web address. The address is suggested from the
name and checked as it's typed (`is_slug_available()`: signed-in only, yes or no, never who owns
it). Addresses are 3 to 63 lower case letters, numbers and single hyphens, can't be changed later,
and can't be one of the reserved names in `packages/core/src/lib/slug.ts` (kept identical to the
database's list by a test). Creating it makes the person its owner and opens it. Staff and
students join through invitations; logo, academic year, classes and inviting staff come next on
the institution's "Getting started" card.

## Invitations

Links look like `https://id.<domain>/invite#<token>` (see the id app). The part after `#` never
reaches a server, so tokens stay out of logs. Accepting opens the institution straight away.

## Cookies and consent (GDPR)

The apps set only strictly necessary cookies: the Supabase session, `lc_invite` (id),
`lc_handoff_*` (10 minutes, during sign-in), `lc_tenant` (previews only) and `lc_consent`. The theme is kept in `localStorage`. The consent banner still asks first, with
"Essential only" and "Allow optional cookies" equally easy, so any optional category added later
(analytics) stays off by default. `useConsent()` tells code whether a category is allowed.
"Cookie settings" in the footer reopens it, and `/cookies` lists everything stored. Keep that
page in step with the code.

## Hosted Supabase Auth settings

See [id-app.md](id-app.md#hosted-supabase-auth-settings): the Site URL is now the id app.
