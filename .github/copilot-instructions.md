# Repository instructions — Selo Cavalcanti

- Treat `main` as production source. Never merge, deploy, change Pages settings, secrets, domains, KV, Supabase, Asaas, or DNS without explicit user authorization.
- This branch `editorial-lab/skills-library` is an isolated skills and documentation lab. Do not merge it into `main` as part of skill installation.
- Read the relevant `.github/skills/*/SKILL.md` before work. Load only skills relevant to the task.
- Inspect the current code and identify the actual stack before proposing dependencies. The current site uses plain HTML, CSS, JavaScript, Cloudflare Pages Functions, and KV; do not introduce React/Next/Vite unless the project has deliberately migrated.
- Preserve desktop behavior when improving mobile. Test both, plus intermediate widths and real interaction states.
- Keep changes minimal, scoped, reversible, and reviewable. Show the diff and verification evidence. Never claim a test passed unless it was actually run.
- Do not invent APIs, environment variables, bindings, secrets, or schema. Verify Cloudflare and Supabase behavior against current docs when implementation depends on it.
- Protect user data and secrets. Never place credentials in source files or logs.
