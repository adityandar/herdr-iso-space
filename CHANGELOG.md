# Changelog

All notable changes to this project are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
