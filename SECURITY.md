# Security and privacy

Learning Coral holds data about children, parents and staff. Security, scalability, stability and
compliance (GDPR and comparable laws) are requirements for every change, not extras.

## Rules for everyone working in this repository

- **No secrets in git.** Only `.env.example` files are committed. Real values live in Vercel,
  Supabase and GitHub secrets. CI scans the full history with gitleaks on every push.
- **Least privilege.** Database tables and functions are not exposed to the API unless a migration
  grants it (`auto_expose_new_tables: false`). Row-level security on every table with user data.
- **Data stays in the EU.** Database in Frankfurt (eu-central-1); server functions in Frankfurt (fra1).
- **Data protection by design.** Collect the minimum, record consent, support export and deletion,
  keep an audit trail for sensitive changes.
- **Dependencies.** Dependabot opens weekly updates; CI fails on high-severity advisories; new
  releases younger than 24 hours are not installed; install scripts are blocked unless allow-listed.
- **Reviewed changes.** Work happens on branches and lands on `main` through pull requests with
  green CI.

## Reporting a vulnerability

Email the maintainers privately (address to be published with the website). Please do not open a
public issue for security problems.
