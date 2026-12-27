---
name: selo-site-development
description: Plan, implement, and review changes to the Selo Cavalcanti website. Use for HTML, CSS, JavaScript, Cloudflare Pages Functions, KV, authentication, subscriptions, content publishing, or site architecture.
---

# Selo Site Development

## Read first
Read `editorial-lab/LEIA-ANTES-DE-CRIAR.md` and `editorial-lab/catalogo-web.md`. Inspect current repository files and the relevant Cloudflare/Supabase/Asaas configuration before implementation. Read the relevant archived skills: Cloudflare Workers Best Practices, Cloudflare Web Performance, Web Visual Direction, and Web Design System.

## Current baseline
The currently inspected repository uses plain HTML, CSS, JavaScript, Cloudflare Pages Functions, and KV. The README documents a `COMICS_IMAGES` KV binding. Verify current code before assuming any details remain true. Do not migrate frameworks or services without an explicit architectural decision.

## Workflow
1. Confirm the user's exact desired behavior and affected route/component.
2. Inspect current implementation, data flow, auth/access control, bindings, secrets, and existing design conventions.
3. Map dependencies and regressions before editing. Prefer the smallest coherent patch.
4. Preserve existing public behavior, reader content, subscription rules, editor workflows, and data.
5. For backend work, validate authentication, authorization, input validation, error handling, rate limits where relevant, and secret handling.
6. For Cloudflare Pages Functions/Workers, verify current platform APIs, bindings, runtime compatibility, and limits against current docs. Never assume a Worker migration is needed.
7. For UI work, define hierarchy, responsive behavior, focus/hover/active/loading/error/empty states, and accessible names.
8. Test relevant flows, including mobile and desktop. Inspect console/network output when tools allow.
9. Review the diff for unrelated changes, secrets, destructive data operations, and accidental changes to published assets.
10. Report exactly what changed and what could not be verified.

## Deployment boundary
Never change production settings, deploy, merge to `main`, change domains/DNS, rotate secrets, mutate KV data, alter Supabase schema/auth, or touch Asaas production settings without explicit authorization. The skills-library branch is not a deployment branch.
