# QA and design gate

Date: 2026-12-13
Environment: Ubuntu VPS `529`, Node 22.22.1, hc 0.1.23, Chromium 1259 via Playwright 1.66.

## Evidence summary

| Area | Result |
| --- | --- |
| TypeScript | `npm run check` and `npm run build` pass |
| Frontend syntax | `node --check public/app.js` and `node --check public/iso-engine.js` pass |
| Asset budget | `public/` is 99,218 bytes raw (index 6,326; CSS 18,440; engine 44,740; app 29,712), under 100,000 |
| Mock WebSocket | 4 workspaces, 9 agents, all five statuses, status changes and 10s heartbeats observed |
| Live WebSocket | 1 workspace, 6 agents from real hc sessions; `hc events: connected (7 live terminals)`; live create and finish transitions changed the room and agent counts |
| Static server | `/`, CSS, JS, `/health` 200; `/favicon.ico` 204; unknown 404; encoded traversal 404; POST 405; HEAD 200; nosniff and no-referrer headers |
| Production path | `npm start -- --mock --port 7599` built `dist/` and served the compiled server and assets |
| Shutdown | SIGTERM exits cleanly, frees the port, no orphan `hc events` child |
| Reconnect | Server kill after live: badge `Reconnecting`, office preserved, no error overlay, automatic recovery to `Live` |
| Initial failure | Static shell with failed WS: error panel, Retry, then `Live` and 4 rooms after the bridge returned |
| Browser QA | 17/17 checks passed at 1440x900, 390x844, and 320x700; reduced motion boot; zero console or page errors in normal operation |
| Keyboard | Canvas arrows, `+`/`-`, `0`, `[`/`]`; visible focus overlay for the screen-reader agent list; Escape closes the inspector |
| Interactions | Fit all, agent and room selection, inspector open and close, Center, copy with feedback, mobile sheet drag, Retry |
| Layout | No horizontal overflow at 320, 390, 1440; mobile sheet within 68dvh; 44px primary tap targets |
| Contrast | Lowest checked pair is `#9a9489` on `#0a111d` at 6.28:1; all status colors and the cyan button text pass AA |

Artifacts from this run are under `/tmp/opencode/qa-herdr/` and `/tmp/opencode/herdr-hud-test/shots/`. They are session artifacts, not repository files.

## Delivery gate

### Hard Gate

- R-02 PASS: no em dash characters anywhere in the project.
- R-03 PASS: no horizontal overflow at 320, 390, or 1440; sheet respects safe areas; 44px mobile targets.
- R-17 PASS: no statistics or metrics are displayed.
- R-18 PASS: no testimonials or fictional people.
- R-23 PASS: no invented logo, photo, or avatar assets. The wordmark is text; avatars are requested procedural characters.
- R-24 PASS: there is no navigation with dead links.
- R-25 PASS: all text pairs checked meet WCAG AA; lowest is 6.28:1.
- R-26 PASS: every control has behavior. Fit all, Center, Copy, Retry, close, and the hidden agent list were exercised.
- R-27 PASS: loading, empty, and error panels exist and were exercised; reconnect preserves stale data with an honest badge.
- R-28 PASS: no FAQ exists.
- R-32 PASS: Tab order, Enter activation, Escape close, visible focus, and canvas keyboard controls were verified.
- R-33 PASS: no patch scripts. All behavior is in source.
- R-34 PASS: dark-only theme is a deliberate ops-console decision; no broken second theme is shipped.
- R-35 PASS: build, server, WebSocket, and browser click-through were run and recorded above.
- R-36 PASS: no security, compliance, performance, or customer claims. The README says what was tested and what was not.
- R-37 PASS: direction is documented in `DESIGN.md` (ENERGY 2 / RHYTHM 2 / MOTION 2).
- R-38 PASS: mock data is labeled `simulator` in the HUD; live data comes from hc.
- R-39 PASS: native buttons, accessible names, cursor states, focus states, reduced motion, `lang`, title, and landmarks. Zoom is not blocked.
- R-40 PASS: no images or iframes; two deferred local scripts; no third-party head scripts; no unmeasured performance score claimed.

### Purpose-Gate

- R-01 PASS: no decorative gradient or neon background. The canvas vignette and flat isometric shading serve scene depth.
- R-04 PASS: no icon library. The only glyphs are functional status marks and a close cross.
- R-06 PASS: system sans for UI, system mono for machine data. No oversized mono headings.
- R-07 PASS: the isometric tile grid is the product content, not a page background pattern.
- R-08 PASS: no decorative button arrows.
- R-09 PASS: pills are functional status filters/indicators, not decorative badges.
- R-10 PASS: blur appears on exactly two surfaces, the top bar and inspector, because they float over live content.
- R-12 PASS: shadows mark the top bar, inspector, and state panels as elevated surfaces only.
- R-13 PASS: glow is limited to status badges, lit monitors, and selection, all tied to agent state.
- R-14 PASS: no feature-card grid.
- R-19 PASS: motion communicates typing, walking, blocked alerts, done/error expiry, and camera continuity. Reduced motion disables non-essential motion.
- R-22 PASS: no stock illustrations; the office is the product.

### Liveliness

- Dials: ENERGY 2 / RHYTHM 2 / MOTION 2, declared in `DESIGN.md`.
- Focal point: the office floor, with the top bar and inspector deferring to it.
- Hierarchical contrast: paper text, muted metadata, functional status colors, one cyan interactive accent.
- One accent: cyan is reserved for focus, selection, and the primary copy action.
- Identity motif: raised isometric room pod with a thin signal edge, repeated per workspace.
- Specific content: real workspace names, paths, agent ids, tasks, turns, and attach commands.

### Craftsmanship and quality locks

- C-1 PASS: each visual decision has a stated reason in `DESIGN.md`.
- C-2 PASS: every interactive element works; no dead controls.
- C-3 PASS: the page exists only for the live office and its inspector, not a template layout.
- C-4 PASS: empty, loading, error, reconnect, mobile, keyboard, and reduced-motion states are covered.
- C-5 PASS: no fabricated evidence, statistics, or claims.
- R-05 PASS: composition follows the product, not a landing-page template.
- R-11 PASS: 6 to 12px radii, no pill-shaped buttons or cards.
- R-15 PASS: actions are specific (`Fit all`, `Copy command`, `Center`, `Retry`).
- R-16 PASS: no buzzwords; labels describe the actual operation.
- R-20 PASS: ink navy, paper, slate, functional status colors, and signal cyan form a specific system.
- R-21 PASS: fixed dark theme is justified for an unattended ops display beside a terminal.
- R-29 PASS: three neutral core tones plus cyan and functional status colors.
- R-30 PASS: no product clone.
- R-31 PASS: major decisions and reasons are recorded in `DESIGN.md`.

## Known gaps

- Safari and Firefox were not run. The CSS keeps `-webkit-backdrop-filter`, uses pointer events, `dvh`, and `inert`, all supported by current versions.
- Real-device GPU frame rate was not measured. Headless software rendering measured 60fps at DPR 1 and 27 to 30fps at DPR 2; the 15fps hidden throttle was measured.
- The live `status` delta merge path was validated against the exact event shapes observed during recon and against live create/finish transitions, but no live agent status change was forced during the final QA window.
- A real screen reader session was not run. The hidden agent list, landmarks, labels, and live regions were inspected and keyboard-tested.
- The systemd unit was syntax-verified but not installed, because this account has no passwordless sudo. The README has the install steps.
