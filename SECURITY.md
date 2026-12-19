# Security and privacy

## Report a concern

If GitHub shows **Security → Report a vulnerability**, use that private channel. Otherwise, contact the maintainer privately. Keep passwords, tokens, pickup codes, user records and verification documents out of public issues, pull requests and screenshots.

## What belongs in Git

- Check in the blank `.env.example`, the database schema and fictional demo data.
- Keep real settings in a local `.env.local` or your hosting provider's production settings. Keep credentials, exports, dashboard screenshots, logs, hosting metadata and private uploads outside the repository.
- Never put customer data, database dumps or service credentials in `public/`. Files there are copied to the website.
- Before pushing, run `git status --short`, `git diff --cached` and `npm run check:github`. The check inspects files in Git's index. Review commit history separately. Ignore rules do not remove files already committed.
- Use GitHub's noreply commit address if you want to keep your email private. Enable two-factor authentication, secret scanning and push protection where available. Give write access only to trusted maintainers.

## Browser and database boundaries

The live client uses two public values, `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Use a modern Supabase publishable key. Anyone using the live website can inspect those settings and network requests.

Never supply a secret or service role key, database password, signing secret or deployment token to Vite. Store any future privileged credentials in a server-side secret store and authorize operations on the server.

- Keep row-level security enabled and the internal database schema outside the exposed API schemas.
- Keep verification documents in the private proofs bucket. Food photos and the guest catalog are public.
- Require confirmed email, use exact authentication redirect URLs and keep dashboard access limited to the project team.
- Test pickup codes, messages, reports and document access with separate accounts before accepting live users.
- Deploy only `dist/`. Keep production settings out of untrusted previews. Review contributions before merging or deploying them.
- Run `npm ci`, `npm test` and `npm audit` before releases. Use `npm run build:demo` for a standalone demo with no live connection.

## If a credential leaks

Revoke or rotate it at the provider immediately. Check usage logs and remove the exposed value from source, history, logs, build artifacts and shared copies where possible. Deleting the latest copy alone leaves prior commits accessible.
