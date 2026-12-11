# Database

Postgres on Supabase. Every change is a migration in `supabase/migrations`, covered by pgTAP tests
in `supabase/tests/database`.

## Running it locally

Needs Docker and the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started).

```sh
pnpm db:start   # start Postgres and apply all migrations
pnpm db:test    # run the database tests
pnpm db:reset   # rebuild the local database from the migrations
```

CI runs the same tests on every push and pull request.

## Tenancy model

One shared database. Every institution (tenant) is walled off from the others by row-level
security, enforced inside Postgres, so a bug in an app can't leak another institution's data.

| Table          | What it holds                                                               |
| -------------- | --------------------------------------------------------------------------- |
| `institutions` | One school, college or university: name, subdomain, type, country, timezone |
| `profiles`     | One per signed-in person: display name and language only                    |
| `memberships`  | Person + institution + role. One row per role, so people can hold several   |
| `invitations`  | An email invited to an institution with a role, until accepted or revoked   |

Roles: `owner`, `admin`, `teacher`, `parent`, `student`.

## Access rules

- People only see institutions they belong to.
- Everyone sees and edits their own profile. Owners, admins and teachers also see the profiles of
  people in their institutions. Parents and students don't see other families.
- People see their own memberships. Owners, admins and teachers see their institution's.
- New people join through invitations (below). Owners and admins can also give extra roles to
  people who already belong to the institution, and remove memberships. Only owners grant or remove the owner role. Anyone can leave.
- An institution always keeps at least one owner, except when an account is erased: erasure is
  never blocked (GDPR).
- Institutions are created only through `create_institution(...)`, which makes the caller the
  owner. The subdomain (`slug`) and `status` are managed by the platform, not by tenants.
- `anon` has no access to any table. Helpers live in the `private` schema, which the API does not
  expose.

## Invitations

All through functions; clients can't write the table directly.

- `create_invitation(institution_id, email, role, expires_in_days = 7)`: owners and admins invite
  an email with a role. Only owners invite owners. Expiry is 1 to 30 days. It returns a secret
  token once, to be sent to the invitee as a link. Inviting the same email and role again
  refreshes the open invitation with a new token, and the old one stops working.
- `accept_invitation(token)`: the invitee, signed in with the same **confirmed** email, gets the
  membership. Fails if the invitation is used, revoked or expired, or the institution is
  suspended. Accepting a role they already hold is harmless.
- `revoke_invitation(id)`: owners and admins close an open invitation. Only owners revoke owner
  invitations.
- Owners and admins can list their institution's invitations. Nobody can read the token hash.
- Only the SHA-256 of a token is stored (256 random bits), so a database copy can't accept
  invitations.
- Retention (GDPR): `private.purge_invitations()` deletes used, revoked and expired invitations
  after 30 days. Only the platform (`service_role`) can run it; it isn't scheduled yet.

Not built yet: sending invitation emails, join codes, guardian links.

## Conventions

- Grant every table and function explicitly; nothing is exposed by default.
- `SECURITY DEFINER` functions set `search_path = ''` and only answer about the calling user.
- Wrap `auth.uid()` and helpers as `(select ...)` in policies so Postgres evaluates them once.
