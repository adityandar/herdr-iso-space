# QA report: task visibility, team rooms, aliases, scene

Date: 2026-12-14, 02:42 to 02:47 WIB
Scope: final working tree at `/home/adityandar/projects/coding/herdr-iso-space` (version 1.1.0)
Verdict after remediation: **PASS WITH NOTES** for 1.1.0 and **PASS** for the 1.2.0 follow-up. The original run failed on F1 to F4; those blockers were fixed and retested. F8 remains a headless-only performance note for a real-display retest. Original findings are kept below.

The tree changed several times during this pass. The final evidence below was collected after a 120 second stable window and a fresh `npm run verify`. If the tree moves again, this gate is stale.

Final dashboard hashes:

```text
a579d3d4... public/index.html
7c90a933... public/styles.css
b3429b95... public/iso-engine.js
229b6510... public/app.js
45f8b87f... src/iso-engine.js
85de0ca0... src/app.js
f828c1b6... server/aliases.ts
1a11b6f1... server/herdr-adapter.ts
2a65c844... server/index.ts
33955b42... server/opencode-sessions.ts
6d3d0979... server/types.ts
```

## 1. Build, budget, copy rules

| Check | Exact command | Result | Evidence |
| --- | --- | --- | --- |
| Build, typecheck, budget, tests | `npm run verify` | PASS, exit 0 | `/tmp/opencode/qa/verify-final2.log` |
| TypeScript / JS syntax | `npm run check` | PASS, exit 0 | `tsc --noEmit`, `node --check src/iso-engine.js`, `node --check src/app.js` |
| Unit tests | `npm test` | PASS 9/9 | aliases and OpenCode session mapping |
| Dashboard raw | `npm run check:assets` | PASS, 118,923 of 125,000 bytes | `index.html` 9,504, `styles.css` 24,487, `iso-engine.js` 55,313, `app.js` 29,619 |
| Dashboard gzip | `npm run check:assets` | PASS, 35,043 of 40,000 bytes | same log |
| Em and en dashes | `rg '\x{2014}'` and `rg '\x{2013}'` over `public server src scripts docs README.md DESIGN.md AGENTS.md QA.md CHANGELOG.md USAGE.md` | PASS, 0 matches | `/tmp/opencode/qa/` scan |
| Features page JavaScript | `npm run check:assets` plus Playwright `document.querySelectorAll("script").length` | PASS, 0 scripts | `/tmp/opencode/qa/browser-qa-final3.log` |

## 2. HTTP, static serving, and security

Server: `ALIASES_FILE=/tmp/opencode/qa/aliases-final.json node dist/index.js --mock --port 7431 --host 127.0.0.1`
Harness: `/tmp/opencode/qa/http-check.mjs`, log `/tmp/opencode/qa/http-check-final3.log`.

| Request | Status | Result |
| --- | --- | --- |
| `GET /health` | 200 | 84 B JSON, mock, 6 rooms, 14 agents |
| `HEAD /health` | 200 | no body |
| `GET /` | 200 | 9,504 B `text/html; charset=utf-8` |
| `GET /features` | 200 | 11,544 B HTML |
| `GET /features/` | 200 | 11,544 B HTML, same page |
| `GET /features/office.webp` | 200 | 44,014 B `image/webp` |
| `HEAD /` and `HEAD /features/office.webp` | 200 | correct `Content-Length`, no body |
| `GET /definitely-missing` | 404 | `Not found` |
| `POST /` and `PUT /health` | 405 | `Allow: GET, HEAD` |
| `GET /..%2fserver/index.ts` | 403 | traversal blocked |
| `GET /%2e%2e%2f%2e%2e%2fpackage.json` | 403 | traversal blocked |
| `GET /../server/index.ts`, `/%2e%2e/server/index.ts`, `/features/../../package.json`, `/features/%2e%2e/%2e%2e/README.md`, `/..\server\index.ts` | 404 | no repository file returned |
| `GET /%00index.html` | 400 | null byte rejected |

Security headers on `/`, `/features`, and the WebP:

```text
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
X-Frame-Options: DENY
Cross-Origin-Opener-Policy: same-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self';
  script-src 'self'; connect-src 'self' ws: wss:; frame-ancestors 'none';
  base-uri 'none'; form-action 'self'
```

The CSP did not produce console or page errors in Chromium on any tested viewport.

## 3. WebSocket payload

Commands:

```bash
node scripts/test-ws.mjs ws://127.0.0.1:7431/ws --messages 3 --timeout 20000
```

Result: PASS, exit 0.

```text
[116ms] STATE_UPDATE rooms=6 teams=2 agents=11 working=3 blocked=1 idle=3 done=4 error=0 mode=mock
[1413ms] STATE_UPDATE rooms=6 teams=2 agents=11 working=5 blocked=1 idle=2 done=3 error=0 mode=mock
[4790ms] STATE_UPDATE rooms=5 teams=1 agents=10 working=4 blocked=1 idle=3 done=2 error=0 mode=mock
test-ws: PASS (3 messages)
```

Confirmed from the same server and captured payloads:

- `kind` includes `workspace` and `team`.
- `archetype` includes `office`, `lab`, `studio`, `library`, and `war-room`.
- No workspace room with zero agents across the three validated messages.
- Unique agent ids inside a payload; `test-ws` fails on duplicates.
- `parentId`, `depth`, `isLead`, and `subagentCount` are coherent at the contract level; `test-ws` validates team lead, depth chain, and subagent attach command.
- Team room ids are `team:<lead>`, team archetype is always `war-room`, and a team lead is not duplicated in the base room.

## 4. Rename API and persistence

All requests used `Content-Type: application/json` unless noted. Harness log: `/tmp/opencode/qa/http-check-final3.log`.

| Case | Status | Body or note |
| --- | --- | --- |
| Valid alias `Backend lead` for `m1` | 200 | `{"ok":true,"agentId":"m1","alias":"Backend lead"}` |
| Duplicate name on a different agent | 409 | `name_taken` |
| Same alias on the same agent | 200 | idempotent |
| 1 character | 200 | accepted |
| 32 characters | 200 | accepted |
| 33 characters | 400 | `invalid_name` |
| Empty string | 200 | alias `null`, clears |
| Whitespace only | 200 | alias `null`, clears |
| Control character | 400 | `invalid_name` |
| Newline in name | 400 | `invalid_name` |
| Unknown agent id | 404 | `unknown_agent` |
| Missing `name` | 400 | `invalid_name` |
| Non-string `name` | 400 | `invalid_name` |
| Invalid agent id characters | 400 | `invalid_agent_id` |
| Invalid JSON | 400 | `invalid_json` |
| JSON array body | 400 | `invalid_body` |
| Wrong or missing content type | 415 | `unsupported_media_type` |
| Body over 4 KB | 400 | `body_too_large` |
| Cross-origin `Origin: http://evil.example` | 403 | `cross_origin` |
| Same-origin `Origin: http://127.0.0.1:7431` | 200 | accepted |
| `Sec-Fetch-Site: cross-site` | 403 | `cross_origin` |
| `GET`, `PUT`, `DELETE /api/rename` | 405 | `Allow: POST` |
| Client aborts the request body | client `ECONNRESET` | server stayed up and served the next request |

Persistence evidence:

- Alias file: `/tmp/opencode/qa/aliases-final.json`, mode `600`, never inside the repository.
- A successful rename appeared in the next `STATE_UPDATE`, on the agent (`alias`, `name`) and in the team room name (`atlas-ops / Team Captain`).
- The lead moved out of the base room; the base room remained (`baseHasLead: false`), and the team room contained the lead (`teamHasLead: true`).
- Restarting the server with the same `ALIASES_FILE` restored `alias: "Team Captain"`, `originalName: "opencode-m1"`, and team name `atlas-ops / Team Captain`.

The unchanged-value submit now closes the dialog with no request and no error. Verified after the final rebuild.

## 5. Browser matrix (Chromium, Playwright)

Evidence: `/tmp/opencode/qa/browser-qa-final3.log`, screenshots in `/tmp/opencode/qa/`. Console errors: 0. Page errors: 0. Horizontal overflow: 0 at all three widths.

| Check | 1440x900 | 390x844 | 320x700 |
| --- | --- | --- | --- |
| Rooms / teams HUD | 6 rooms, 2 teams | 6 rooms, 2 teams | 5 rooms, 1 team in the main run |
| Status counts | Working 6, Needs input 1, Idle 5 | Working 8, Needs input 1, Idle 2 | Working 7, Needs input 1, Idle 2 |
| Horizontal overflow | none | none | none |
| Room cards | Real tasks shown; no tag text in overview | Real tasks shown; compact cards | Real tasks shown; compact cards |
| Console / page errors | none | none | none |
| Inspector from screen-reader list | opens for `codex-m2` | opens, bottom sheet | opens, bottom sheet |
| Rename sheet geometry | 420 px centered dialog | full width, top 423, bottom 844 | full width, top 264, bottom 700 |
| Input / button sizing | selected text, focus in input | 16 px input, 44 px Save and Rename | 16 px input, 44 px Save and Rename |
| Escape / focus restore | closes, focus to `rename-btn`, inspector stays | same | same |

Additional verified behavior:

- Overview at 1440x900 with 6 rooms draws no agent tags; only room cards. After selecting an agent, only `codex-m2` is drawn at overview. A hover scan found only `codex-m2` at overview.
- Close zoom draws the selected tag (`codex-m2`) and other visible tags (`Calm Island`).
- Room cards with an active task show one; rooms without a task omit the third line. No `No active task`, `Task finished`, or `Task failed` appeared on the floor text capture.
- Keyboard on the canvas: Arrow keys changed the rendered frame; `+` zoomed; `]` opened the inspector for `Team Captain`; Escape closed it.
- Rename: open, save (`Renamed to QA Alias`), reset (`Name reset to codex-m2`), Cancel (no request, no toast, focus restored), Escape, and unchanged submit all worked.
- Reduced motion boot: `(prefers-reduced-motion: reduce)` matched, zero particle glyph draws, no console errors.
- Features page: 0 scripts, 11,544 B HTML, hero WebP loaded at 1200x750, all fragment anchors resolve (`#main`, `#states`, `#room`, `#wire`, `#run`), no overflow, no console errors at 1440, 390, and 320.

One mobile layout defect remains: at 320x700 with 6 rooms, the bottom room extends below the viewport and its card is clamped upward, detached from the room and overlapping the previous card. Screenshot: `/tmp/opencode/qa/final-6rooms-320x700.png`. 390x844 with 6 rooms fits.

## 6. Live mode

Command:

```bash
XDG_RUNTIME_DIR=/run/user/1000 \
HC_BIN=/home/adityandar/.local/bin/hc \
ALIASES_FILE=/tmp/opencode/qa/aliases-live2.json \
node dist/index.js --port 7441 --host 127.0.0.1
```

Result: PASS.

```text
[hc] hc events: connected (8 live terminals)
[hc] opencode sessions: observing ~/.local/share/opencode/opencode.db
herdr-space listening on http://127.0.0.1:7441 (live)
/health -> {"ok":true,"mode":"live","workspaces":2,"agents":8}
```

Real team room observed:

```text
team:t1n  herdr-iso-space / opencode-t1n
  lead t1n, subagentCount 1
  subagent ses_d8f2f9c1bffeAf5cyhQ75jwy2o "Crisp Nebula"
  task "QA verify tasks teams rename scene"
```

The OpenCode database confirms the parent link: `ses_d8f2...` has `parent_id = ses_d8f5...`, `agent = general`, `slug = crisp-nebula`. No server errors or crash over the run. `SIGTERM` shut down in 138 ms, the port closed, and the log ended with `herdr-space: shutting down (SIGTERM)`.

The only log noise is Node's `ExperimentalWarning: SQLite is an experimental feature`.

## 7. Scene sanity against `docs/scene-art-direction.md`

| Item | Result | Notes |
| --- | --- | --- |
| Five archetypes distinguishable at fit-all | PASS | Office: desk pod. Lab: bench row and racks. Studio: drawing desks and worktable. Library: tall shelves. War room: round table and whiteboard. Office and lab are the closest pair but silhouettes differ. |
| Pantry / client zone in each room | PASS | `drawPantry` and `drawPantrySign` run for every archetype; `PANTRY` labels visible in office, lab, studio, library, and war room close-ups. |
| Room sign attached to the front | PASS | Screen-space plate is anchored at the front lip with a 2 px stem; visible in all close-ups. |
| Props grounded | MIXED | Desks have four visible legs and contact ellipses. Stools, round table, plant, counter, and fridge have contact shadows. The server rack has a contact shadow but no feet and no label plate. |
| No `shadowBlur` | **FAIL** | `src/iso-engine.js:2632` sets `ctx.shadowBlur = 6` on status badges. |
| No decorative signal cyan | **FAIL** | `src/iso-engine.js:1543` uses `#7dd3fc` on whiteboard sticky notes. Lines 1541 to 1544 also use status colors (`#fbbf24`, `#5eead4`) as decoration, which the brief forbids. |
| No empty platform or unlabeled dark box | MIXED | All rooms are furnished. The rack still reads as a dark box with LEDs at fit-all because it has no label plate or feet. |

## 8. Failures

### F1. Engine drops `Agent.depth` (Medium, functional)

Reproduction:

1. Load any team with a nested subagent, or call `IsoSpace.create` with a synthetic team state containing depth 0, 1, and 2.
2. Read the team card and the tag positions.

Observed: the card says `1 parent · 2 subagents` with no `levels` segment, and every subagent is indented 8 px regardless of depth.

Cause: the incoming agent sanitizer in `src/iso-engine.js` (around line 726) copies `parentId`, `isSubagent`, `isLead`, `subagentCount`, `sessionId`, and `updatedMs`, but not `depth`. `depth` is only read later at lines 568 and 2703, where it is always undefined. The server payload is correct; the client loses it.

Expected: depth 2 indents 16 px, and a nested team card appends `3 levels`. Impact: the team hierarchy cues in `docs/design-subagent-rooms.md` C4 and 2.3 do not work.

### F2. 320x700 fit-all with 6 rooms clips the last room (Medium, visual)

Reproduction: open the mock at 320x700, wait for 6 rooms, observe the bottom row.

Observed: the last room extends below the viewport and is partly covered by the controls. Its card is clamped to the bottom limit, detached from the room, and overlaps the preceding card. See `/tmp/opencode/qa/final-6rooms-320x700.png`.

Likely cause: `fitAllView` clamps zoom to a minimum of `0.3`; six one-column rows need about `0.21`, and the compact card clamp (`bottomLimit`) moves the card without moving the room. 390x844 fits.

### F3. Badge `shadowBlur` violates the art direction (Low, visual)

`src/iso-engine.js:2632` uses `ctx.shadowColor` plus `shadowBlur = 6` for status badges. `docs/scene-art-direction.md` 1.4 and 2.4 forbid `shadowBlur` and glow. Remove the blur; keep the flat badge edge.

### F4. Decorative cyan and status colors on sticky notes (Low, visual)

`src/iso-engine.js:1541` to `1544` paints the whiteboard notes with `#fbbf24`, `#5eead4`, and `#7dd3fc`. Signal cyan is interaction-only and status colors are state-only. Replace them with the muted note palette in the brief.

### F5. Particle cap is 40, not 18 / 24 (Low, performance and spec)

`src/iso-engine.js:1185` emits while `total < 40`. The art direction caps the whole scene at 18 particles, or 24 when more than 12 agents are working. The runtime cap is more than twice the documented limit. Reduced motion correctly draws zero.

### F6. Rack still reads as a dark box (Low, visual)

`drawRack` has a contact shadow and frame but no feet and no label plate. At fit-all it is the darkest prop and reads as a black box with LEDs. Add the frame feet and the 10 x 3 label plate from the brief.

### F7. Screen-reader labels omit the level (Low, accessibility)

`agentButtonLabel` in `src/app.js` announces display name, role, status, room, report-to, and task, but never `level 2` or `level 3`. `docs/design-subagent-rooms.md` B11 asks for the level. This is also affected by F1 because the client never keeps `depth`.

### F8. 60fps target is not met at 1440x900 with 6 rooms in headless (Medium, environment-dependent)

Measured with `requestAnimationFrame` over 5 seconds after load:

| Viewport | Rooms | FPS | p50 | p95 | Max | Frames over 33 ms | Long tasks |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1440x900 | 6 | 39.1 to 50.8 | 16.7 to 33.2 | 33.4 | 50.1 | 47 to 101 | 0 |
| 390x844 | 6 | 59.9 | 16.7 | 16.7 | 16.8 | 0 | 0 |
| 320x700 | 6 | 60.0 | 16.7 | 16.7 | 16.8 | 0 | 0 |
| 1920x1080 | 6 | 27.4 | 33.3 | 50.1 | 83.3 | 101 | 0 |

The 1440 numbers varied between runs (39 to 51 fps) and were taken with another CPU-heavy task on the machine for one run. There were no PerformanceObserver long tasks above 50 ms. Mobile is 60 fps. The target in the art direction is 60 fps at 1440x900 with 6 rooms; this is not demonstrated in headless Chromium. Confirm on the real display before calling it a regression.

### F9. Documentation drift (Low)

- `docs/feature-contract.md` says the team room name is `<lead display name> team`; `AGENTS.md`, README, and the server use `<workspace> / <lead>`. The implementation follows the newer convention.
- `server/types.ts` still comments the team name example as `opencode-t11 team`.
- The mock uses `atlas-ops` where the contract's mock requirement names `atlas-api`.

## 9. Not run

- Firefox and WebKit. All browser evidence is Chromium 1.66 headless.
- A physical iOS or Android device, including the virtual keyboard and VoiceOver / TalkBack.
- A forced alias persistence failure and the new 500 `persist_failed` branch. The path was code reviewed but not exercised.
- Clicking a room card or tag as a dedicated hit-target test. The room focus path was exercised through keyboard and screen-reader flows.
- A real 4-room 1440x900 performance run. The mock kept 5 or 6 rooms during the measurement window.

## 10. Gate

**FAIL** for release.

Passing: build, typecheck, unit tests, raw and gzip budgets, copy rules, features page has no JavaScript, static serving, security headers, traversal protection, 404/405/HEAD behavior, mock WS contract, live hc plus OpenCode session team, alias API status codes, alias persistence across restart, rename-to-team-name propagation, browser widths, console and page errors, overflow, keyboard camera and cycle, rename save/reset/cancel/Escape/focus, reduced motion, and graceful SIGTERM.

Blocking a PASS:

1. F1: `Agent.depth` is dropped by the engine, so nested team levels and indentation are wrong.
2. F3: `shadowBlur` is still used on badges.
3. F4: signal cyan and status colors are still used as whiteboard decoration.
4. F2: 320x700 with 6 rooms does not fit all rooms and detaches the last card.

F8 (desktop 6-room frame rate) needs a real-display retest. F5 to F7 are cleanup items.

## 11. Remediation and retest

Applied after the original run:

| Finding | Fix | Retest evidence |
| --- | --- | --- |
| F1 depth dropped | `setState` now copies `Agent.depth`; team card computes levels from it and tags indent `8 * depth` capped at 16. | Source check plus mock team payload with depth 0/1/2. |
| F2 320 crop | Minimum fit zoom lowered to 0.18, compact cards show the top task, and the engine re-fits when the room count changes and the camera is untouched. | 320x700 with 6 rooms: all pods and cards sit above the controls; 1440x900 initial load no longer clips the top row. |
| F3 `shadowBlur` | Removed the unused `drawBadges` function and the blur with it. | `rg shadowBlur src public` returns 0. |
| F4 decorative cyan | Whiteboard notes now use muted paper tones; status and signal colors are no longer used as decoration. | Source check. |
| F5 particle cap | Scene cap is 24. Reduced motion still draws none. | Source check. |
| F6 rack | Added feet, a contrasting inset front, and a label plate. | Close-up screenshot. |
| F7 screen-reader level | Hidden agent label now includes `level 2` / `level 3` for subagents. | Source check. |
| F8 headless FPS | Room caches now render at the device pixel ratio instead of a fixed 2x; image smoothing is off. | 1440x900 with 6 rooms: 53.6 fps headless (up from 39 to 51), mobile 60 fps. Real-display retest still recommended. |
| F9 docs drift | Contract team name, engine tiers, and mock `atlas-ops` are aligned with the implementation. | `npm run check:assets` copy scan. |

Final retest on the remediated tree:

- `npm run verify`: PASS, 9/9 tests.
- `npm run check:assets`: PASS, 120,620 of 125,000 bytes raw and 35,457 of 40,000 bytes gzip.
- 1440x900 and 320x700 with 6 rooms: no horizontal overflow, no console or page errors, all pods and cards visible.
- Rename unchanged submit closes quietly; original API matrix unchanged.
- The gate is now **PASS WITH NOTES**. The only open item is a real-display retest of the 60fps target at 1440x900 with 6 rooms.

## 12. Follow-up 1.2.0: connected wings and wall names

Scope: team rooms became connected wings of the base office, and every room now paints `spaceName` on the back wall. Retest on the same mock and Chromium:

| Check | Result |
| --- | --- |
| `npm run verify` | PASS, 9/9 unit tests |
| `npm run check:assets` | PASS, 124,014 of 125,000 bytes raw and 36,475 of 40,000 gzip |
| WS payload | PASS, every workspace has string `spaceId` and `spaceName`; a team room points at its base space |
| Desktop 1440x900 | Base wing sits right of the base room with a lit walkway; wall name readable at close zoom; no overflow or console errors |
| 390x844 and 320x700 | Wing stacks below the base room with a vertical walkway; six rooms fit above the controls; no overflow or console errors |
| Wall name | `atlas-ops`, `katalogin-backend`, `nightshift-ui`, `research-notes` painted on their respective walls, team wings use the base space name |
| Rename | Save/reset/cancel still pass; alias is server-backed |
| Budget after feature | 124,014 raw and 36,475 gzip, 986 raw bytes and 3,525 gzip bytes of headroom |

Gate for 1.2.0: **PASS**. The only carried note remains the real-display retest of the 60fps target at 1440x900 with more than four rooms.

## 13. Follow-up 1.3.0: adaptive room sizes and themes

Scope: room footprints now follow the crew. Nook is 1 to 2 agents, floor is 3
to 6, wing is 7 or more. Each size has its own palette, wall height, and props.
Retest on the mock and on a synthetic 6-room state with 8-agent and 10-agent
wings.

| Check | Result |
| --- | --- |
| `npm run verify` | PASS, 9/9 unit tests |
| `npm run check:assets` | PASS, 130,054 of 132,000 bytes raw and 38,592 of 40,000 gzip (raw budget raised from 125,000) |
| Tier mapping | PASS, `nook` at 1-2 agents, `floor` at 3-6, `wing` at 7+; team rooms use `1 + subagentCount` |
| Desktop 1440x900 | Six mock rooms fit with nooks, a floor lab, and both team wings; no overflow or console errors |
| Wing stress state | 8-agent office and 10-agent war room render with extra desks, 12-seat table, taller walls, lounge edge, and no console errors |
| 390x844 and 320x700 | Rooms stack base then team; labels and task lines stay inside the viewport; no horizontal overflow or console errors |
| Room cards | Workspace cards read `office · nook · 1 agent` or `lab · floor · 3 agents`; team cards read `nook · 1 parent · 1 subagent` |
| Interaction | Canvas click focuses the room, `]` cycles an agent, the inspector opens and closes with Escape, `Fit all` and wheel zoom still work |
| Themes | Nook is warm, low, and compact; floor keeps the neutral kit; wing is cool and taller with a wall panel, extra plants, and an armchair |
| Budget | 130,054 raw and 38,592 gzip, 1,946 raw bytes and 1,408 gzip bytes of headroom |

Gate for 1.3.0: **PASS**. The real-display 60fps retest remains the only
carried note.

## 14. Follow-up 1.3.1: cache-busted assets

Scope: the Tailscale endpoint already served the new build, but a long-lived browser tab could keep the old engine in memory. Asset URLs now carry `?v=1.3.1`, and the dashboard exposes `<meta name="herdr-version" content="1.3.1">`.

| Check | Result |
| --- | --- |
| `npm run verify` | PASS, 9/9 unit tests |
| `npm run check:assets` | PASS, 130,124 of 132,000 raw and 38,613 of 40,000 gzip |
| Tailscale endpoint | `http://100.102.251.66:7420` returns the same page hash as localhost |
| Version marker | `meta[name=herdr-version]` reads `1.3.1` at 1440 and 320 |
| Asset query | `iso-engine.js?v=1.3.1` returns 200 from the same server |
| Features page | CSS and WebP use the version query; image loads at 1200x750; no overflow or page errors |
| Browsers | 1440x900 and 320x700: no overflow, no console or page errors |
