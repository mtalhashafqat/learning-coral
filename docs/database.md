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
security, enforced inside Postgres, so a bug in an app can't leak another school's data.

| Table          | What it holds                                                               |
| -------------- | --------------------------------------------------------------------------- |
| `institutions` | One school, college or university: name, subdomain, type, country, timezone |
| `profiles`     | One per signed-in person: display name and language only                    |
| `memberships`  | Person + institution + role. One row per role, so people can hold several   |

Roles: `owner`, `admin`, `teacher`, `parent`, `student`.

## Access rules

- People only see institutions they belong to.
- Everyone sees and edits their own profile. Owners, admins and teachers also see the profiles of
  people in their institutions. Parents and students don't see other families.
- People see their own memberships. Owners, admins and teachers see their institution's.
- Owners and admins can give extra roles to people who already belong to the institution, and
  remove memberships. Only owners grant or remove the owner role. Anyone can leave.
- An institution always keeps at least one owner, except when an account is erased: erasure is
  never blocked (GDPR).
- Institutions are created only through `create_institution(...)`, which makes the caller the
  owner. The subdomain (`slug`) and `status` are managed by the platform, not by tenants.
- `anon` has no access to any table. Helpers live in the `private` schema, which the API does not
  expose.

## Conventions

- Grant every table and function explicitly; nothing is exposed by default.
- `SECURITY DEFINER` functions set `search_path = ''` and only answer about the calling user.
- Wrap `auth.uid()` and helpers as `(select ...)` in policies so Postgres evaluates them once.
