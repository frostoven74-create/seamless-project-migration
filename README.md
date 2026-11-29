# EARTH//OS — The Living Planet

A sustainability intelligence and action platform built on the 17 UN Sustainable Development Goals.

EARTH//OS helps a school or community group take one real local problem, map it to official SDG
targets, model a small set of interventions, and see exactly what still needs measuring before any
claim is trustworthy. Nothing on the site is presented as verified unless a source says so.

## What's inside

- **Cinematic introduction** (`/`, first visit) — a 45-second real-time film: a lit planet, a
  mycelium network, the 17 goals in orbit and their recorded relationships, then the wordmark. It
  is skippable, replayable, silent unless you turn sound on, and replaced by a still, text-led
  sequence when `prefers-reduced-motion` is set. It plays once per browser (`earthos.intro.seen`).
- **SDG reference** (`/sdgs`) — the 17 goals with their official targets, searchable and filterable.
- **Ripple engine** (`/ripple`) — a pilot intervention modeller, with an optional AI research step
  that drafts causes, target links and open questions.
- **Earth atlas** (`/atlas`) — a map layer over the same goal data.
- **Discover** (`/discover`) — how the system works, with an interaction explorer across all 17 goals.
- **About** (`/about`) — method, source register, verification states and known limitations.
- **Workspace** — goals, evidence and notes saved in your browser's `localStorage` (`earthos.v1`).

## Honesty rules this project follows

- No fabricated statistics, citations or sources. Every entry in the source register is a real
  organisation and document.
- Model output is labelled as model output, kept inside a fixed JSON schema, and any target code or
  source id it invents is discarded before it reaches the screen.
- Numbers that matter are computed deterministically from inputs the user supplies.
- Missing or unavailable data is shown as missing, not estimated.

## Stack

TanStack Start (React 19) · Vite · Tailwind CSS v4 · MapLibre GL · Bun.

## Development

Requires [Bun](https://bun.sh) (the lockfile is `bun.lock`).

```sh
bun install
bun run dev      # http://localhost:3000
bun run build
bun run test     # vitest
bunx tsc --noEmit
```

## Deployment

Builds use TanStack Start's official Cloudflare Workers recipe (`@cloudflare/vite-plugin`), which
runs the Worker in workerd during `vite dev` / `vite preview` and emits `dist/server` (Worker) plus
`dist/client` (static assets).

```sh
bun run build        # vite build
bun run preview      # run the built Worker locally in workerd
bun run deploy       # build, then wrangler deploy (needs `wrangler login`)
```

`wrangler.jsonc` is the build input; the plugin writes the deployment config it actually uses under
`dist/server/wrangler.json`. Do not pass `--config` to `wrangler deploy`.

### Freebuff Sites

Sites receives prepared artifacts, not source, and its Publish button cannot build this project: it
resolves the package manager from `bun.lock` and spawns `bun run build`, and it then runs
`wrangler deploy --dry-run` against the `src/server.ts` entry, which needs the Vite plugin's
virtual `tanstack-start-manifest` module and fails outside `vite build`. Publish through the Sites
tool with a prebuilt manifest instead:

```sh
npm run sites:build   # vite build, then package sites-out/ (Worker modules + client assets)
# then publish sites-out/manifest.json with the Sites deploy tool
```

The packaged artifact is the same Worker the plugin emits — run it locally with `wrangler dev`
pointed at `sites-out/worker/index.js` to check Workers compatibility before publishing.
