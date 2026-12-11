# Branch protection

The branch flow itself (feature branches, `development`, releases to `main`) is described in
[CONTRIBUTING.md](../CONTRIBUTING.md).

## `main`

`main` is guarded by two GitHub rulesets. Their exact definitions live in
[`.github/rulesets/`](../.github/rulesets/) so they can be re-applied to any copy of the repo
(for example the intravar mirror).

### 1. `main: core protection (no bypass)`

Nobody can bypass this one, the repo owner included.

- `main` cannot be deleted.
- No force pushes, and no direct pushes: every change arrives through a pull request.
- The required CI checks (`checks` and `secret-scan` from GitHub Actions) must pass.
- The PR branch must be up to date with `main` before it merges. GitHub never merges a PR
  with conflicts.
- All review conversations must be resolved.

### 2. `main: owner approval gate`

- A PR needs one approving review from a code owner ([`CODEOWNERS`](../.github/CODEOWNERS):
  `@mtalhashafqat`), and the approval is dismissed if new commits are pushed afterwards.
- GitHub does not let anyone approve their own PR. PRs that Claude opens are pushed with the
  owner's own GitHub login, so the owner is their author and cannot approve them. For those,
  the repo admin role may bypass **this ruleset only, and only from a pull request**: on the
  PR page, tick "Merge without waiting for requirements to be met (bypass rules)" and merge.
  That click is the explicit approval. Ruleset 1 still applies, so checks, up-to-date and
  no-conflicts are never skipped.
- PRs from others (Dependabot, collaborators) can be approved normally.

## `development`

One ruleset, `development: integration branch`, with no bypass:

- `development` cannot be deleted, force-pushed or pushed to directly; changes arrive through PRs.
- The required checks `checks`, `database` and `secret-scan` must pass.
- No approval is needed, so Claude may merge (or enable auto-merge on) PRs into `development`
  once checks pass. Only merge commits are allowed, so feature commits keep their identity
  when the same branch is later released to `main`.
- The PR branch does **not** have to be up to date with `development`. Feature branches start
  from `main`, and requiring them to be up to date would pull unreleased work into them.
  GitHub still refuses PRs with conflicts.

## Limits

- The repo owner is an admin and can always edit or disable rulesets. GitHub has no way to
  lock the owner out of their own settings.
- Claude works with the owner's GitHub login, so GitHub cannot tell the two apart. The gate
  against Claude merging is a working rule: Claude never approves or merges a PR into `main`
  without the owner's explicit go-ahead. Claude's sessions also cannot change rulesets.

## Applying the rulesets

```sh
gh api -X POST repos/OWNER/REPO/rulesets --input .github/rulesets/main-core.json
gh api -X POST repos/OWNER/REPO/rulesets --input .github/rulesets/main-approval.json
gh api -X POST repos/OWNER/REPO/rulesets --input .github/rulesets/development.json
```

Auto-merge also needs the repository setting "Allow auto-merge" (Settings → General), and feature
branches must survive their first merge, so leave "Automatically delete head branches" off.

Rulesets on private repos owned by a personal account need GitHub Pro; public repos get them
free.
