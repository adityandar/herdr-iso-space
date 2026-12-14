# Changelog

All notable changes to this project are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.4.1] - 2026-12-14

### Fixed

- Removed the ignored `Cross-Origin-Opener-Policy` response header. It is not
  honored on the plain HTTP Tailscale origin and produced a console error.
  CSP, frame denial, nosniff, and referrer policy remain.
- Asset and theme URLs use `v=1.4.1`.

## [1.4.0] - 2026-12-14

### Added

- Four selectable themes: Night, Blueprint, Ember, and Paper.
- Four lazy-loaded packs under `public/themes/`, generated from
  `src/themes/`. The browser fetches only the selected pack; switching back
  uses the in-memory copy.
- Theme picker in the top bar with four preview swatches, a native dialog,
  loading and failure states, persistence, and focus return.
- Engine theme registry: `IsoSpace.registerTheme`, `getTheme`, and
  `engine.setTheme`. Room palettes, tier tints, surfaces, patterns, vignette,
  tags, cards, signs, connectors, selection, and status colors follow the pack.
- Paper light theme with its own palette, status colors, wall treatment, and
  stone floor; Blueprint uses a drafting grid, Ember uses planks.

### Changed

- Core dashboard budget is 150,000 raw and 47,000 gzip. Each generated theme
  pack is capped at 8,000 raw and 4,000 gzip.
- Initial network cost is the core plus exactly one theme pack.
- Dashboard assets and theme URLs carry `v=1.4.0`; the meta version is 1.4.0.

## [1.3.1] - 2026-12-14

### Fixed

- Dashboard assets now carry `?v=1.3.1`, and the page exposes
  `<meta name="herdr-version">`. A normal reload can no longer keep an old
  engine or client after a deploy.
- The features stylesheet and screenshot use the same version query.

## [1.3.0] - 2026-12-14

### Added

- Rooms now size themselves to the crew: `nook` for 1 to 2 agents,
  `floor` for 3 to 6, and `wing` for 7 or more. The room card names the
  interior and the size, for example `office · nook · 2 agents`.
- Each size carries its own theme. The nook is warm, low, and compact with a
  floor lamp; the floor keeps the original kit; the wing is cooler and taller
  with a wall panel, a lounge edge, extra plants, and extra desks.
- Team war rooms follow the same tiers, adding four more seats and a wider
  table on the wing.

### Changed

- Room pod geometry, cache bounds, walkways, hit testing, labels, and agent
  walking targets are derived from the room plan instead of fixed coordinates.
- The dashboard raw budget moves from 125,000 to 132,000 bytes to fit the three
  size plans. Current payload is 130,054 bytes raw and 38,592 bytes gzip, still
  inside the 40,000-byte gzip limit.

## [1.2.0] - 2026-12-14

### Added

- Team rooms are now connected wings of their base office. Desktop places the
  wing to the right with a lit walkway; phones place it below with a vertical
  walkway.
- Every room paints its base space name on the back wall. A team wing carries
  the base office name, not the composed team label.
- `Workspace.spaceId` and `Workspace.spaceName` in the shared contract.

### Changed

- Room packing is cluster-based: a base room and its teams stay together in
  reading order, and connected wings take their own row when needed.
- Dashboard budget after this feature is 124,014 of 125,000 raw bytes and
  36,475 of 40,000 gzip.

## [1.1.0] - 2026-12-14

### Added

- Task visibility on the floor: room cards show the top active task at overview,
  and flat collision-managed agent tags show display name and task when zoomed
  in. No invented tasks for idle agents.
- OpenCode subagent teams. A lead with live descendants moves into a
  `<workspace> / <lead>` war room, with subagents seated around the table. The
  room dissolves when the team finishes.
- Persistent display-name aliases with `POST /api/rename`, duplicate-name
  rejection, a native rename dialog, a mobile bottom sheet, reset, and focus
  restore.
- Five room interiors: office, lab, studio, library, and war room, with walls,
  pantry, meeting nook, shelves, racks, rugs, doors, and readable props.
- `src/iso-engine.js` and `src/app.js` as readable sources, with terser builds
  into `public/`.
- Unit tests for alias persistence and OpenCode session mapping.
- Continuous integration on Node 20 and 22: typecheck, build, asset budget,
  copy rules, unit tests, and a mock WebSocket smoke test.
- `scripts/check-assets.mjs` to enforce the dashboard byte budget and ban em
  dashes in user-facing copy and docs.
- Weekly Dependabot updates for npm and GitHub Actions.
- Editor and line-ending defaults, plus release history.

### Changed

- Dashboard byte budget is 125,000 raw bytes. The engine and client are
  generated from `src/` and minified, so the readable sources do not count.
- README now carries CI, runtime, and dependency badges, and the simulator
  screenshot is visible on the project page.

### Fixed

- Removed README links to `USAGE.md`, which was never committed.

## [1.0.0] - 2026-12-13

### Added

- 2.5D isometric office driven by `hc events --json` and a 1.5s `hc ls` poll.
- Workspace rooms, five agent states, task inspector, copy command, camera
  controls, mobile bottom sheet, and screen-reader agent list.
- Mock simulator, WebSocket keep-alive and reconnect, static feature page at
  `/features`, systemd unit, and protocol smoke test.
