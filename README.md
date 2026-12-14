# Herdr Isometric Space

[![CI](https://github.com/adityandar/herdr-iso-space/actions/workflows/ci.yml/badge.svg)](https://github.com/adityandar/herdr-iso-space/actions/workflows/ci.yml)
[![Node](https://img.shields.io/badge/node-20%20%7C%2022-5eead4)](package.json)
[![Frontend dependencies](https://img.shields.io/badge/frontend%20deps-0-7dd3fc)](#architecture)

A live 2.5D isometric office for AI coding agents managed by Herdr Core (`hc`) on a headless Ubuntu VPS. Each Herdr workspace becomes a room. Each terminal becomes a little character whose posture, badge, and desk tell you whether it is working, blocked, idle, done, or in error.

Built for a single operator on a private Tailscale network. Pure 2D Canvas, no WebGL, no Three.js, no frontend dependencies.

![The isometric office in simulator mode](public/features/office.webp)

```
 Browser (desktop / phone)            VPS
 ┌──────────────────────┐      ┌─────────────────────────────┐
 │ Canvas office        │      │  Node 22 + ws               │
 │ HUD + inspector      │◀────▶│  :7420  static + /ws        │
 │ WebSocket reconnect  │  WS  │  herdr-adapter              │
 └──────────────────────┘      │   ├─ hc events --json       │
                               │   ├─ hc ls --json (1.5s)    │
                               │   └─ hc server status       │
                               └──────────────┬──────────────┘
                                              │ Unix socket
                                     ┌────────▼─────────┐
                                     │ Herdr Core (hc)  │
                                     │ live terminals   │
                                     └──────────────────┘
```

## What it shows

- One raised isometric room per workspace, sized to the crew: `nook` for 1 to 2 agents, `floor` for 3 to 6, and `wing` for 7 or more. The room card carries the workspace name, interior, size, agent counts, and the top active task.
- Five interiors: office, lab, studio, library, and war room. Each has its own desks, pantry, meeting nook, wall treatment, props, and rug so a room reads as a place before you read the label. Each size also has a theme: the nook is warm and compact with a low wall and one lamp, the floor keeps the original neutral kit, and the wing is cooler and taller with a second shelf, lounge edge, and extra desks.
- One stylized avatar per agent, with deterministic colors. Working agents sit and type with lit monitors and drifting code particles. Blocked agents stand with a raised hand, an amber status rail, and a pulsing room edge. Idle agents walk to the pantry and breathe. Done and error mark the task tag for ten seconds, then settle to idle.
- Task visibility at three zoom tiers: room cards show the top active task at overview, collision-managed agent tags show display name and task when zoomed in, and close zoom widens them. Idle agents never get an invented task.
- Team rooms: when a terminal's OpenCode session has live subagents, the lead moves into `<workspace> / <lead>` as a war room. The wing is attached to its base office with a walkway, and both rooms paint the space name on the wall. Subagents take seats around the table. A larger team grows the war room from nook to wing. The room dissolves when the team finishes.
- Top bar: connection state (`Connecting`, `Live`, `Reconnecting`, `Offline`), room and team counts, Working / Needs input / Idle counts, and a theme picker for Night, Blueprint, Ember, and Paper. Only the selected theme pack is fetched.
- Themes: Night is the default ink-navy room. Blueprint is a drafting grid in blue linework, Ember is a charcoal workshop in copper and smoked wood, and Paper is a fully light editorial studio. The choice persists and a failed pack keeps the previous theme.
- Inspector: workspace, path, agent id, role, the full current task with detail and kind, turn, relative last-active time, progress, team context, subagent list, a `Center` action, and a one-tap `Copy command` for `hc attach <address>`. `Rename` opens a dialog or mobile bottom sheet and persists a display alias on the server.
- Desktop: drag to pan, wheel to zoom, click an agent or room, `Fit all`. Tapping an agent brings it into view and opens the inspector. Mobile: one-finger drag, two-finger pinch, bottom-sheet inspector, 44px tap targets. The canvas is keyboard focusable: arrows pan, `+`/`-` zoom, `0` fits, `[`/`]` cycle agents.
- Rendering drops to 15fps when the tab is hidden and respects `prefers-reduced-motion`.
- A static feature overview at `/features` explains the states, room model, data path, camera controls, and deployment. It links back to the live dashboard and does not load the canvas engine.

## Requirements

- Ubuntu with Node.js 20 or newer (Node 22 tested).
- `hc` 0.1.x installed for the same Unix user that runs this service.
- Tailscale on the VPS and on the devices you use. No public exposure is needed.
- The hc core must already be running (`hc server status`). The dashboard does not start or stop agents.

## Quick start

```bash
cd ~/projects/coding/herdr-iso-space
npm ci
npm run check
npm run build
```

Demo without touching hc:

```bash
npm start -- --mock
```

Open `http://127.0.0.1:7420`. The mock generator cycles four workspaces, up to two team rooms, every agent state, and all five room archetypes.

Live mode:

```bash
npm start
```

Open `http://100.102.251.66:7420` from any Tailscale device (replace with `tailscale ip -4` on your VPS). The server binds `0.0.0.0` by default so the Tailscale interface works; use the host firewall if you do not want it on the LAN.

The feature overview is at `/features` on the same host, for example `http://100.102.251.66:7420/features`. The dashboard also links to it from the top bar on desktop.

## Configuration

| Setting | Default | Meaning |
| --- | --- | --- |
| `HOST` / `--host` | `0.0.0.0` | HTTP bind address |
| `PORT` / `--port` | `7420` | HTTP and WebSocket port |
| `HC_BIN` | auto | Path to hc. Discovery tries `hc`, `~/.local/bin/hc`, `/usr/local/bin/hc`, `/usr/bin/hc` |
| `OPENCODE_DB` | `~/.local/share/opencode/opencode.db` | OpenCode session database read by the optional subagent observer |
| `OPENCODE_SESSIONS` | on | Set to `off` to ignore OpenCode sessions and show terminals only |
| `ALIASES_FILE` | `~/.local/state/herdr-iso-space/aliases.json` | Persistent display aliases written by `POST /api/rename` |
| `--mock` | off | Simulated workspaces and teams, no hc calls |

The WebSocket endpoint is `/ws` on the same port. `GET /health` returns a small JSON status document.

## Data flow

1. The adapter spawns `hc events --json`. Its first line is a full terminal snapshot, then one JSON-RPC notification per change (`created`, `status`, `title`, `turn`, `labels`, `finished`, `removed`, and so on).
2. Deltas merge into an in-memory terminal map. A 1.5s `hc ls --json` poll catches drift and new or vanished terminals, and `hc get` fills in full records when needed.
3. Terminals are grouped by the `herdr.space` label into rooms, filtered to live agents (bare shells with no status, name, or label are dropped), and normalized to the contract in `server/types.ts`.
4. An optional read-only observer walks the OpenCode `session_v2` tree from the session ids in each terminal's `records`. A terminal with live descendants becomes a team room, `<workspace> / <lead>`, with its subagents. Team rooms last while a descendant is visible.
5. Aliases from `ALIASES_FILE` replace display names only. `POST /api/rename` validates, persists, and broadcasts a fresh snapshot.
6. The server broadcasts `STATE_UPDATE` only when the normalized payload changes, plus `HEARTBEAT` every 10s. Mobile clients stay idle-quiet between changes.
7. The browser reconnects with exponential backoff (800ms to 8s) and requests a fresh snapshot on open. The canvas draws room cards at overview, collision-managed task tags at closer zoom, and five room interiors: office, lab, studio, library, war room.

### WebSocket payload

```json
{
  "type": "STATE_UPDATE",
  "timestamp": 1734000000000,
  "server": {
    "hostname": "vps-herdr",
    "uptime": "4d 12h",
    "mode": "live",
    "version": "0.1.23",
    "core": "vps-herdr"
  },
  "workspaces": [
    {
      "id": "sp229d883dab24b56b1af1b65762465733",
      "name": "katalogin-backend",
      "path": "/home/user/projects/katalogin",
      "kind": "workspace",
      "archetype": "lab",
      "spaceId": "sp229d883dab24b56b1af1b65762465733",
      "spaceName": "katalogin-backend",
      "parentAgentId": null,
      "agents": [
        {
          "id": "t11",
          "name": "opencode-t11",
          "role": "OpenCode",
          "status": "working",
          "currentTask": "Refactoring auth middleware",
          "taskDetail": null,
          "taskKind": null,
          "attachCommand": "hc attach t11",
          "lastActive": "2s ago",
          "lastActiveMs": 1733999998000,
          "turn": 17,
          "progress": null,
          "machine": null,
          "parentId": null,
          "depth": 0,
          "sessionId": "ses_d925172a5ffeeZy1WOc2hU4F9O",
          "isSubagent": false,
          "isLead": false,
          "subagentCount": 0,
          "updatedMs": 1733999998000,
          "alias": null,
          "originalName": "opencode-t11"
        }
      ]
    },
    {
      "id": "team:t15",
      "name": "sellercatalog / checkout-fix",
      "path": "/home/user/projects/sellercatalog",
      "kind": "team",
      "archetype": "war-room",
      "spaceId": "sp229d883dab24b56b1af1b65762465733",
      "spaceName": "sellercatalog",
      "parentAgentId": "t15",
      "agents": [
        {
          "id": "t15",
          "name": "checkout-fix",
          "role": "OpenCode",
          "status": "working",
          "currentTask": "Review checkout retry policy",
          "parentId": null,
          "depth": 0,
          "isSubagent": false,
          "isLead": true,
          "subagentCount": 2
        },
        {
          "id": "ses_d8f50e493ffej3TftULvN2eZXN",
          "name": "Clever Knight",
          "role": "General",
          "status": "working",
          "currentTask": "Trace failed retries",
          "parentId": "t15",
          "depth": 1,
          "isSubagent": true,
          "isLead": false,
          "subagentCount": 0
        }
      ]
    }
  ]
}
```

`HEARTBEAT` carries `timestamp` and `server` only. The full interfaces live in [`server/types.ts`](server/types.ts).

## Build and verify

```bash
npm run verify
npm start -- --mock
npm run test:ws -- ws://127.0.0.1:7420/ws --messages 3 --timeout 20000
```

`verify` runs the asset builds, JS syntax checks, `tsc`, the byte budget, and the unit tests for aliases and session mapping. `test:ws` validates the payload shape, unique agent ids, known statuses, team coherence, and counts. Both exit non-zero on a bad result.

## Deploy as a systemd service

The repository ships [`deploy/herdr-space.service`](deploy/herdr-space.service). It assumes `/opt/herdr-iso-space`, user `adityandar`, and UID 1000. Adjust those three values for your account.

```bash
sudo mkdir -p /opt/herdr-iso-space
sudo rsync -a --delete \
  --exclude node_modules --exclude .git \
  ./ /opt/herdr-iso-space/
cd /opt/herdr-iso-space
sudo npm ci
sudo npm run build
sudo npm prune --omit=dev

sudo cp deploy/herdr-space.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now herdr-space
sudo systemctl status herdr-space
journalctl -u herdr-space -f
```

The unit sets `XDG_RUNTIME_DIR=/run/user/1000` and `HC_BIN=/home/adityandar/.local/bin/hc`. Both matter: hc talks to `/run/user/1000/herdr-core/default.sock`, and systemd does not inherit your shell `PATH`. If hc reports `keeps_running_after_logout: true` and you want sessions to survive logout without an active login, enable lingering once with `sudo loginctl enable-linger adityandar`.

To restart after an update:

```bash
sudo systemctl restart herdr-space
```

For a demo unit without hc, append `--mock` to `ExecStart`.

### HTTPS on Tailscale (optional)

HTTP on the Tailscale IP is fine inside the tailnet. If you want HTTPS and a MagicDNS name:

```bash
sudo tailscale serve --bg 7420
tailscale serve status
```

Then open the printed `https://<machine>.<tailnet>.ts.net` URL. The WebSocket upgrades through Tailscale Serve automatically.

## Security

- No application login. Access control is the tailnet. Do not publish port 7420 to the public internet.
- The server reads hc state and the OpenCode session database read-only. It never sends keys, kills terminals, or accepts arbitrary commands from the browser.
- The only write endpoint is `POST /api/rename`. It requires JSON, rejects cross-origin and cross-site requests, limits the body to 4KB, validates 1 to 32 characters, rejects duplicate display names, and writes only the alias file outside the repository.
- Static serving is path-traversal guarded and sends `nosniff`, `no-referrer`, frame denial, a same-origin CSP, and a restrictive permissions policy.
- `hc attach` is deliberately left to your SSH client. The browser only copies the command.

## Layout

```
herdr-iso-space/
├── server/
│   ├── index.ts             HTTP + WebSocket server, rename API
│   ├── herdr-adapter.ts     hc events/poll adapter, rooms, teams, mock
│   ├── opencode-sessions.ts optional read-only subagent observer
│   ├── aliases.ts           persistent display-name aliases
│   └── types.ts             shared contract
├── src/
│   ├── iso-engine.js        readable isometric renderer source
│   ├── app.js               readable WebSocket, HUD, inspector source
│   └── themes/              four readable theme packs
├── public/
│   ├── index.html           shell + HUD
│   ├── styles.css           dark instrument UI
│   ├── iso-engine.js        generated minified renderer
│   ├── app.js               generated minified client
│   ├── themes/              generated lazy theme packs
│   └── features/
│       ├── index.html       static feature landing page at /features
│       ├── features.css     landing page styles
│       └── office.webp      real dashboard screenshot, simulator mode
├── test/                    node:test suites
├── docs/                    contract, design, scene, copy, and theme briefs
├── deploy/herdr-space.service
├── scripts/test-ws.mjs      protocol smoke test
├── scripts/check-assets.mjs byte budget and copy rules
├── scripts/build-engine.mjs terser build for the renderer
├── scripts/build-app.mjs    terser build for the client
├── scripts/build-themes.mjs terser build for theme packs
├── DESIGN.md                visual direction and engine contract
├── QA.md                    test evidence, design gate, known gaps
├── CHANGELOG.md             release history
├── USAGE.md                 measured CPU, memory, disk, bandwidth
└── AGENTS.md                build, architecture, and conventions
```

## Troubleshooting

- **`No agents on the floor` in live mode.** Run `hc ls --json`. If terminals exist but have no `herdr.space` label and no agent status, start an agent through hc (`hc run opencode`). Bare shells are filtered on purpose.
- **Service starts but hc is unreachable.** Check `HC_BIN` and `XDG_RUNTIME_DIR` in the unit, and confirm the socket exists: `ls -l /run/user/1000/herdr-core/default.sock`. The service retries and shows an empty office rather than crashing.
- **Port already in use.** `ss -ltnp | grep 7420`, then stop the old process or set `PORT`.
- **Phone cannot connect.** Confirm both devices show in `tailscale status`, then use `http://100.x.y.z:7420` from the VPS `tailscale ip -4`, not `localhost`.
- **Inspector copy does nothing.** Tailscale HTTP is not a secure context, so the app falls back to `document.execCommand`. If the browser still blocks it, the command is selected for manual copy.
- **No team room appears.** Check `OPENCODE_SESSIONS` and that the OpenCode database exists. The observer is optional and disabled on Node builds without `node:sqlite`; terminals still render normally.
- **Rename says the name is taken.** Display names are unique across the current floor. Pick another name or clear the other alias first.
- **Rename is rejected as cross-origin.** Open the dashboard through the same host and port you use for the API. Do not mix a Tailscale hostname with a localhost origin.

## Status

Working prototype, verified against live hc 0.1.23 sessions, the OpenCode session database, and the built-in mock. No application auth, no frontend framework, no runtime frontend dependencies.

- Dashboard core: 147,358 bytes raw and 42,355 bytes gzip across `index.html`, `styles.css`, `iso-engine.js`, and `app.js`, under the 150,000-byte raw and 47,000-byte gzip budget checked by `npm run check:assets`, with zero external fonts, images, or libraries. `iso-engine.js`, `app.js`, and theme packs are generated from `src/` and minified with terser. Initial load adds exactly one theme pack of about 2.5KB raw and 1.2KB gzip.
- The `/features` page is a separate static page. It loads one local WebP screenshot and does not load the dashboard scripts.
- The floor reads as five places: office, lab, studio, library, and war room. Room cards show the top active task at overview; agent task tags appear when zoomed in and are collision-managed. Rooms grow from nook to floor to wing as the crew grows, and each size carries its own palette and props.
- Team rooms are built from the OpenCode `session_v2` tree. A lead with visible subagents moves into `<workspace> / <lead>`, the war room sizes itself to the team, and the room dissolves when the subagents finish.
- Rename is server-backed: `POST /api/rename`, atomic alias persistence outside the repository, duplicate-name rejection, and a native dialog with a mobile bottom sheet.
- Browser checks: 1440x900, 390x844, and 320x700, no horizontal overflow, no page or console errors. Inspector, task tags, team context, rename save/reset/cancel, focus restore, keyboard cycling, reconnect, and the mobile sheet were exercised. Four themes were checked at all widths; only the selected pack is requested, switching back makes no request, Paper is light across the page, canvas, tags, cards, inspector, and rename dialog, and a failed pack keeps the previous theme.
- Server checks: `tsc` clean, 9 unit tests, production build served from `dist/`, mock and live WebSocket payloads validated, graceful shutdown, traversal protection, and rename API status codes including 409.

See [`QA.md`](QA.md) and [`docs/qa-features.md`](docs/qa-features.md) for the click-through, design gate, and known gaps. See [`CHANGELOG.md`](CHANGELOG.md) for release history and [`USAGE.md`](USAGE.md) for the resource snapshot.
