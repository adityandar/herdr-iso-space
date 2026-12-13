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

- One raised isometric room per workspace, arranged in a stable grid. Workspace name and agent count sit on the room edge.
- One stylized avatar per agent, with deterministic colors. Working agents sit and type with lit monitors and drifting code particles. Blocked agents stand with a raised hand, an amber `!`, and a pulsing room edge. Idle agents walk to the lounge and breathe. Done and error show a `✓` or `×` for ten seconds, then settle to idle.
- Top bar: connection state (`Connecting`, `Live`, `Reconnecting`, `Offline`), room count, and Working / Needs input / Idle counts.
- Inspector: workspace, path, agent id, role, task, turn, relative last-active time, progress, a `Center` action, and a one-tap `Copy command` for `hc attach <address>`.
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
```

Demo without touching hc:

```bash
npm start -- --mock
```

Open `http://127.0.0.1:7420`. The mock generator cycles four workspaces and every agent state.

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
| `--mock` | off | Simulated workspaces, no hc calls |

The WebSocket endpoint is `/ws` on the same port. `GET /health` returns a small JSON status document.

## Data flow

1. The adapter spawns `hc events --json`. Its first line is a full terminal snapshot, then one JSON-RPC notification per change (`created`, `status`, `title`, `turn`, `labels`, `finished`, `removed`, and so on).
2. Deltas merge into an in-memory terminal map. A 1.5s `hc ls --json` poll catches drift and new or vanished terminals, and `hc get` fills in full records when needed.
3. Terminals are grouped by the `herdr.space` label into rooms, filtered to live agents (bare shells with no status, name, or label are dropped), and normalized to the contract in `server/types.ts`.
4. The server broadcasts `STATE_UPDATE` only when the normalized payload changes, plus `HEARTBEAT` every 10s. Mobile clients stay idle-quiet between changes.
5. The browser reconnects with exponential backoff (800ms to 8s) and requests a fresh snapshot on open.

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
      "agents": [
        {
          "id": "t11",
          "name": "opencode-t11",
          "role": "OpenCode",
          "status": "working",
          "currentTask": "Refactoring auth middleware",
          "attachCommand": "hc attach t11",
          "lastActive": "2s ago",
          "lastActiveMs": 1733999998000,
          "turn": 17,
          "progress": null,
          "machine": null
        }
      ]
    }
  ]
}
```

`HEARTBEAT` carries `timestamp` and `server` only. The full interfaces live in [`server/types.ts`](server/types.ts).

## Build and verify

```bash
npm run check
npm run build
npm start -- --mock
npm run test:ws -- ws://127.0.0.1:7420/ws --messages 3 --timeout 20000
```

`test:ws` validates the payload shape, unique agent ids, known statuses, and counts. It exits non-zero on a bad or missing message.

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
- The server only reads hc state. It never sends keys, kills terminals, or accepts commands from the browser.
- Static serving is path-traversal guarded and sends `X-Content-Type-Options: nosniff`.
- `hc attach` is deliberately left to your SSH client. The browser only copies the command.

## Layout

```
herdr-iso-space/
├── server/
│   ├── index.ts             single-port HTTP + WebSocket server
│   ├── herdr-adapter.ts     hc events/poll adapter, normalizer, mock generator
│   └── types.ts             shared contract
├── public/
│   ├── index.html           shell + HUD
│   ├── styles.css           dark instrument UI
│   ├── iso-engine.js        isometric renderer and camera
│   ├── app.js               WebSocket client, inspector, controls
│   └── features/
│       ├── index.html       static feature landing page at /features
│       ├── features.css     landing page styles
│       └── office.webp      real dashboard screenshot, simulator mode
├── deploy/herdr-space.service
├── scripts/test-ws.mjs      protocol smoke test
├── scripts/check-assets.mjs byte budget and copy rules
├── DESIGN.md                visual direction and engine contract
├── QA.md                    test evidence, design gate, known gaps
├── CHANGELOG.md             release history
└── AGENTS.md                build, architecture, and conventions
```

## Troubleshooting

- **`No agents on the floor` in live mode.** Run `hc ls --json`. If terminals exist but have no `herdr.space` label and no agent status, start an agent through hc (`hc run opencode`). Bare shells are filtered on purpose.
- **Service starts but hc is unreachable.** Check `HC_BIN` and `XDG_RUNTIME_DIR` in the unit, and confirm the socket exists: `ls -l /run/user/1000/herdr-core/default.sock`. The service retries and shows an empty office rather than crashing.
- **Port already in use.** `ss -ltnp | grep 7420`, then stop the old process or set `PORT`.
- **Phone cannot connect.** Confirm both devices show in `tailscale status`, then use `http://100.x.y.z:7420` from the VPS `tailscale ip -4`, not `localhost`.
- **Inspector copy does nothing.** Tailscale HTTP is not a secure context, so the app falls back to `document.execCommand`. If the browser still blocks it, the command is selected for manual copy.

## Status

Working prototype, verified against live hc 0.1.23 sessions and the built-in mock. No database, no auth, no frontend build step.

- Dashboard payload: 99,715 bytes raw across `index.html`, `styles.css`, `iso-engine.js`, and `app.js`, under the 100KB budget checked by `npm run check:assets`, with zero external fonts, images, or libraries.
- The `/features` page is a separate static page. It loads one local 31KB WebP screenshot and does not load the dashboard scripts.
- Browser checks: dashboard 17/17 at 1440x900, 390x844, and 320x700; features page 49/49 at the same widths. Every anchor resolves, the hero image loads, and there are no console or page errors. Inspector, copy fallback, reconnect, initial error plus retry, keyboard cycling, and the mobile sheet were exercised.
- Server checks: `tsc` clean, production build served from `dist/`, mock and live WebSocket payloads validated, graceful shutdown, and a read-only static path with traversal protection.

See [`QA.md`](QA.md) for the full click-through, design gate, and known gaps. See [`CHANGELOG.md`](CHANGELOG.md) for release history.
