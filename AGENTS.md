# Working in this repository

EARTH//OS is a TanStack Start app (React 19, Vite, Tailwind v4, Bun) built with TanStack Start's
official Cloudflare Workers recipe (`@cloudflare/vite-plugin`) and deployed to the Cloudflare Workers
runtime.

## Commands

```sh
bun install
bun run dev            # dev server
bun run build          # production build
bun run test           # vitest
bunx tsc --noEmit      # typecheck (no package script)
bun run lint           # eslint
```

## Ground rules

- **Do not rewrite published git history.** No force pushing, and no rebasing, amending or
  squashing commits that are already pushed — other people and tools track this branch.
- **Keep the branch working.** Commits that land here are built and shown to users, so run
  `bunx tsc --noEmit` and `bun run test` before calling a change done.
- **Generated files.** Do not hand-edit anything under `src/generated/`, or any file whose header
  says it is generated.
- **Secrets.** Never commit secret values. Server-side keys live in the host's secret store, not in
  the repo and never in browser code.
- **Data honesty.** Do not invent statistics, sources, citations or API integrations. Model output
  is labelled as model output, and any invented target code or source id must be discarded before it
  reaches the UI. Anything unverified is shown as unverified, and missing data as missing.
- **Scope.** Fix the cause of a problem rather than hiding it: no disabled checks, weakened
  assertions or silent error swallowing.
