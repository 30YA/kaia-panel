<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Project Instructions For AI Agents

Before changing code in this project, read [docs/AI_AGENT_GUIDE.md](docs/AI_AGENT_GUIDE.md).

Core rule: build new UI and features from the existing project primitives:

- Use shadcn components from `@/shared/components/ui/*`.
- Use `useAPI` from `@/core/hooks/useAPI` for client-side API calls.
- Define API endpoints in `src/core/services/**/apis.ts` and register scopes in `src/core/services/apis.ts`.
- Keep route files in `src/app`; keep reusable app code under `src/core` and `src/shared`.
- Follow the installed Next.js docs in `node_modules/next/dist/docs/`, not outdated framework assumptions.

## Permanent KAIA Admin boundaries

- Keep this repository an independent, business-first Admin client. Use feature boundaries, strict types and the existing shadcn design system with Persian RTL, IRANSansX and both themes.
- Use synthetic fixtures and replaceable feature adapters. Keep real backend implementation, direct database access, provider integrations and secrets outside this project.
- Use the storefront handoff as the shared domain reference. Review Admin contracts with Backend and relevant owners, record versions and compatibility, and avoid silent breaking changes.
- Require backend-validated staff identity and server-side authorization for production operations. Client permissions and local references support UI development only.
- Run type checking, Biome and the production build. Exercise navigation, themes, mobile layouts and browser diagnostics for shell changes. Record pre-existing failures and checks that could not run.
- Follow the [Admin architecture](docs/admin/architecture.md), [roadmap](docs/admin/roadmap.md) and [API conventions](docs/admin/api/conventions.md).

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Authorization

- Use the shared permission registry and route/action guards for new administrative features. Use effective grants from the validated staff session when integrating Backend. Recheck permissions before mutations and enforce action and resource scope on the server.
