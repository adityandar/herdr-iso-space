# Herdr Isometric Space: design and integration direction

## Design read

Reading this as: an operations instrument for one developer running a small fleet of AI coding agents, viewed as a miniature office at night, in a quiet technical style. Dial ENERGY 2 / RHYTHM 2 / MOTION 2.

The product is not a marketing page. It is a live control surface. The office is the content; the HUD is the instrument glass. Every pixel either shows agent state or gets out of the way.

## Identity decisions and reasons

- **Ink navy field with a single warm paper text tone.** The dark theme is justified by the product: it runs unattended on a wall display or phone at night, beside a terminal. Not "dark because tech".
- **One interactive accent: signal cyan (`#7dd3fc`).** Reserved for focus rings, the primary copy action, and selection. Status colors are functional data, not decoration.
- **Functional status palette.** working `#5eead4`, blocked `#fbbf24`, idle `#94a3b8`, done `#4ade80`, error `#fb7185`. These never appear as generic decoration. They map one to one with agent state.
- **Type.** UI text uses the system sans stack for legibility. IDs, paths, commands, counts, and room labels use the system monospace stack because they are machine data, not for terminal cosplay. No large monospace headings, no wide uppercase tracking.
- **Glass as an accent, twice.** Only the top status bar and the inspector use backdrop blur. Reason: they float over the animated office and must preserve context underneath. No glass cards, no glass buttons, no glass room labels.
- **Flat isometric shading, not gradients.** Room surfaces use two or three flat tones to read as 3D. A soft vignette grounds the scene. No blue-purple gradient, no glowing orbs, no dot-grid background, no neon everywhere.
- **Motion is state, not decoration.** Typing, walking to the lounge, pulsing blocked alerts, and 10-second done/error badges all communicate real agent state. Camera easing exists to preserve spatial orientation. Nothing animates just to fill time.
- **Identity motif: the raised isometric room pod with a thin signal edge.** Repeated for every workspace. Rooms are the product's unit of meaning.
- **Size is meaning.** A room grows with its crew: `nook` for 1 to 2 agents, `floor` for 3 to 6, and `wing` for 7 or more. Each size has its own theme without changing the functional palette: the nook is warm, low, and compact with one lamp; the floor keeps the neutral kit; the wing is cooler and taller with an open lounge edge, extra desks, and a second wall panel.

## Layout

- Full-viewport canvas. No page scroll.
- Top status bar: wordmark, connection state, room count, three status pills. On mobile it wraps to two compact rows without overflow.
- Bottom-left camera controls: `Fit all` plus a short interaction hint. On mobile the hint shrinks to one line.
- Inspector: right-side glass panel on desktop (340px), bottom sheet on mobile (max 68dvh), dismissible. It is the only elevated surface. Rename uses a native dialog on desktop that becomes a bottom sheet on mobile.
- The floor has three zoom tiers. Overview (`z < 0.85`) shows one room card per room with name, counts, and the top active task. Floor (`0.85..1.25`) shows flat agent tags: status rail, display name, current task. Close (`z >= 1.25`) widens the tag. There is no speech-bubble tail, uppercase header, or separate nameplate.
- A team room uses the war-room interior. The lead sits at the table head; subagents take the remaining seats. Depth is shown by tag indent and the room card counts, not by nested pods. The war room footprint and seat ring follow the same nook, floor, and wing tiers as a workspace, so a large team gets an open table rather than a crowded one.
- A team room is a connected wing of its base office. Desktop places it to the right with a walkway; narrow screens place it below. The base space name is painted on the room wall, including on the wing.
- Four themes: Night, Blueprint, Ember, and Paper. Night is the default ink navy. Blueprint is an ink-blue drafting grid. Ember is a charcoal workshop with copper and smoked wood. Paper is a fully light editorial studio with ink text and a cool blue interaction accent.
- Themes are lazy. The top bar trigger opens a native dialog with four three-band swatches. Only the selected pack is fetched; switching back uses the in-memory copy. The selected key persists. A failed pack keeps the previous theme.
- Theme packs own CSS tokens and scene tokens. The core ships Night defaults and theme infrastructure, not all palettes. Status colors remain functional; signal accent is interaction only.
- The room card count line names the interior and size, for example `office · nook · 2 agents` or `wing · 1 parent · 5 subagents`. The tier is never inferred from the room name.
- A visually hidden agent list gives screen-reader and keyboard users access to every agent. The canvas is focusable and supports arrow pan, `+`/`-` zoom, `0` fit, `[`/`]` cycle agents.
- A small `Features` link sits at the end of the top bar on desktop and points at `/features`. It is hidden on mobile to keep the HUD compact.

## Features page

`/features` is a static editorial page, no JavaScript, that explains the five states, the room model, the data path, the camera, and deployment.

- Same tokens as the dashboard: ink, paper, mute, signal cyan, functional status colors. System sans for reading, mono for machine facts.
- Two-column hero with one real simulator screenshot. No fake product shot, no stock illustration, no glass, no gradients, no icon library.
- Section rhythm is editorial: a state ledger, an asymmetric room split with an inspector example, a four-part data path, a camera key list, and a command list.
- The hero image is the only bitmap. It has explicit width and height, `fetchpriority="high"`, and alt text.
- Dial for this page: ENERGY 2 / RHYTHM 2 / MOTION 1. No animation beyond link hover and focus.
- `/features` and `/features/` both serve the page. The dashboard top bar links to it on desktop; the page links back to `/` in the header, hero, and footer.

## Isometric engine contract

`src/iso-engine.js` is the readable source. `public/iso-engine.js` is generated by `scripts/build-engine.mjs` with terser and exposes exactly one global:

```js
window.IsoSpace = { create(canvas, options) }
```

`create` returns an engine object:

```js
engine.setState(workspaces)        // Workspace[] from server/types.ts
engine.setSelectedAgent(idOrNull)  // draw selection ring
engine.fitAll()                    // frame every room
engine.focusAgent(agentId, screenOffsetY) // optional pixel offset, negative moves it up
engine.focusWorkspace(workspaceId) // center on one room
engine.setReducedMotion(bool)      // disable non-essential motion
engine.destroy()                   // remove listeners and stop rAF
```

`options`:

```js
{
  onSelect: (hit) => void,
  // hit = { type: "agent", agentId, workspaceId }
  //     | { type: "room", workspaceId }
  //     | null
  onHover: (hit) => void, // same shape, may be omitted
  reducedMotion: false
}
```

The engine owns canvas sizing, device pixel ratio, camera pan/zoom, pointer and touch input, hit testing, all office drawing, and status animations. It must not fetch data or touch DOM outside its canvas.

`src/app.js` owns WebSocket, HUD, inspector, task context, rename, copy command, connection states, keyboard shortcuts, and calls only the API above. `public/app.js` is generated by `scripts/build-app.mjs`.

The engine also reads `Workspace.kind`, `Workspace.archetype`, `Workspace.parentAgentId`, and the task, team, and alias fields on `Agent`. It must keep drawing independent of the DOM: no fetch, no storage, no network.

## Copy rules

- No em dash characters anywhere.
- Plain, specific labels: `Copy command`, `Fit all`, `Reconnecting`, `Needs input`, `No agents on the floor`.
- Empty state says what to do: `Start one with hc run opencode`, with the command shown in monospace.
- No invented statistics, testimonials, or claims.

## Acceptance checks

- 4 rooms on screen at 1440x900 with readable labels; fit-all works on 390x844 mobile.
- 60fps desktop, throttled to 15fps when `document.hidden`; no layout shift.
- Working, blocked, idle, done, and error are visually distinct at a glance.
- Each archetype is readable at fit-all without its label: office desk pod, lab bench row and racks, studio drawing desks and worktable, library tall shelves, war-room table and whiteboard.
- Each size is readable at fit-all: a nook is visibly smaller and warmer, a floor is the original pod, and a wing is larger, cooler, taller, and carries the open lounge edge.
- Room cards show the top active task and never invent a task when none exists.
- Team rooms appear only with a live descendant, keep the lead at the table head, and dissolve when the team finishes.
- Each of the four themes is distinct at fit-all and close zoom. Paper is genuinely light across page, canvas, tags, cards, inspector, and rename dialog.
- Theme switching requests only the chosen pack, and switching back makes no request.
- No horizontal overflow at 320px width; tap targets at least 44px.
- All text meets WCAG AA against its actual background.
- Focus visible on every control; Escape closes the inspector.
- Dashboard assets (`index.html`, `styles.css`, `iso-engine.js`, `app.js`) stay under 125KB raw and 40KB gzip, checked by `npm run check:assets`. The engine and client are minified from `src/`. The `/features` page is a separate static asset set.
- `/features` has no horizontal overflow at 320, 390, or 1440, every anchor resolves, the hero image loads, and there is no console error.
