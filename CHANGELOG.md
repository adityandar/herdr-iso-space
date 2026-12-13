# Changelog

All notable changes to this project are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Continuous integration on Node 20 and 22: typecheck, build, asset budget,
  copy rules, and a mock WebSocket smoke test.
- `scripts/check-assets.mjs` to enforce the dashboard byte budget and ban em
  dashes in user-facing copy and docs.
- Weekly Dependabot updates for npm and GitHub Actions.
- Editor and line-ending defaults, plus release history.

### Changed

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
