# Project: herdr-iso-space

2.5D isometric dashboard for live Herdr Core (`hc`) agents on this VPS. Node 22 and TypeScript on the server, plain JS and one HTML5 canvas on the client. No frontend dependencies, no WebGL, no Three.js.

## Commands

```bash
npm install
npm run check                  # tsc --noEmit
npm run build                  # tsc -> dist/
npm run dev -- --mock          # tsx, no build
npm start -- --mock            # builds via prestart, then dist/index.js --mock
npm start                      # live hc mode, 0.0.0.0:7420
npm run test:ws -- ws://127.0.0.1:7420/ws --messages 3
```

`--port`, `--host`, `PORT`, and `HOST` override the defaults. `HC_BIN` overrides hc discovery.

## Architecture

- `server/types.ts`: the shared contract. Change it first, then both sides. `Workspace[]` is the only payload the renderer receives.
- `server/herdr-adapter.ts`: spawns `hc events --json` (first line is a full snapshot, then JSON-RPC `event` notifications), merges deltas into a terminal map, polls `hc ls --json` every 1.5s for drift, and normalizes terminals into workspace rooms. `--mock` replaces hc with a cycling simulator.
- `server/index.ts`: single-port static server plus `/ws` broadcaster. Sends `STATE_UPDATE` only when the normalized snapshot changes and `HEARTBEAT` every 10s. `/health` is for checks.
- `public/iso-engine.js`: pure Canvas isometric renderer. Exposes `window.IsoSpace.create(canvas, options)` with `setState`, `fitAll`, `focusAgent`, `focusWorkspace`, `setSelectedAgent`, `setReducedMotion`, `destroy`.
- `public/app.js`: WebSocket reconnect, HUD counts, inspector, copy command, state panels, screen-reader agent list. It does not draw the office.
- `public/index.html` + `styles.css`: shell and HUD. Glass is limited to the top bar and inspector. Status colors are functional.

## hc notes

- Room key is the `herdr.space` label. `where` is only a display label (`<workspace> / <tab>`). Use `foreground.cwd || cwd` for paths.
- Bare shells with no labels, name, or status are filtered out.
- Attach is per terminal: `hc attach t11`. There is no workspace-level attach.
- `status.state` is one of `idle`, `working`, `done`, `blocked`, `error`; `status_ms` is epoch milliseconds.
- `hc events` needs a buffered newline parser (snapshots can exceed 100KB) and a restart when the child dies.
- Under systemd, set `XDG_RUNTIME_DIR=/run/user/1000` and `HC_BIN=/home/adityandar/.local/bin/hc`.

## Conventions

- Do not add frontend dependencies or web fonts. Keep the total `public/` payload under 100,000 bytes. Check with `wc -c public/*`.
- `public/app.js` is written without leading indentation and `public/iso-engine.js` is minified on purpose, to hold that byte budget. Do not reformat them in place without rechecking the budget.
- No em dash characters in UI copy, comments, or docs.
- Status colors: working `#5eead4`, blocked `#fbbf24`, idle `#94a3b8`, done `#4ade80`, error `#fb7185`. Signal cyan `#7dd3fc` is the only interactive accent.
- Verify with `npm run check`, a mock WS smoke test, and a Playwright pass at 1440x900 and 390x844 before calling a change done.
- Keep `README.md`, `DESIGN.md`, and this file in sync with behavior changes.
