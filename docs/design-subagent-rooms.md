# Floor tasks, team rooms, and rename: design spec and build reconciliation

Status: design deliverable. This subagent did not modify any source file. Only this document was created.

Final implementation note: the native rename dialog and the team inspector section were kept because the terser-built dashboard landed at 118,961 bytes raw and 35,060 bytes gzip, inside the 125,000 raw / 40,000 gzip budget. The flat task tag, overview room card, team-room naming, and 320px compact card rules from this document were implemented. Section 10 records the original budget reconciliation.

The working tree changed during this pass. When the pass started, the dashboard was 99,715 bytes with no rename or team code. It now contains a rename dialog, a server alias API, OpenCode session teams, a team inspector, canvas task bubbles, and additional room interiors. The dashboard measured 117,537 bytes at 01:49 and 131,816 bytes at 01:54 while the tree was still being written. Section 0 records the baselines. Section 10 reconciles this spec with what is already built.

---

## 0. Baselines and the budget emergency

The brief says 93,328 bytes. That figure excludes `public/index.html`:

| Measurement | index.html | styles.css | iso-engine.js | app.js | Total | Room left |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Brief, index.html omitted | 0 | 18,819 | 44,740 | 29,769 | 93,328 | 6,672 |
| Start of this pass | 6,387 | 18,819 | 44,740 | 29,769 | 99,715 | 285 |
| Working tree, 01:49 WIB | 9,528 | 25,072 | 33,929 | 49,008 | 117,537 | -17,537 |
| Working tree, 01:54 WIB | 9,528 | 25,072 | 49,406 | 47,810 | 131,816 | **-31,816** |

93,328 + 6,387 = 99,715. The convention in `AGENTS.md` counts all four files, so the real starting headroom was 285 bytes, not 6,672. The tree is still moving, so treat the numbers as a snapshot and re-measure before every decision. At 01:54 the dashboard was 31,816 bytes over the hard cap. The trend is not converging.

What changed between the baselines:

- The engine was rebuilt from `src/iso-engine.js` through `scripts/build-engine.mjs`. The built engine grew from 33,929 bytes at 01:49 to 49,406 at 01:54 as new room interiors and task UI landed. The source is not counted.
- `app.js` grew from 29,769 to 47,810 bytes with the rename client, the alias API client, the team inspector, and team context helpers.
- `styles.css` grew by 6,253 bytes for the rename dialog, the team section, and the expanded inspector.
- `index.html` grew by 3,141 bytes for the rename dialog and the team section.
- The server gained `server/aliases.ts` and `server/opencode-sessions.ts`. Server files are outside the budget.

This changes the job. The three requested features exist in some form. The design question is now whether they read as a quiet operations instrument, and the engineering question is how to remove 31.8 KB or more without losing the requirements. Both are answered below.

Hard gate after any change: `wc -c public/index.html public/styles.css public/iso-engine.js public/app.js` must be at most 100,000. Working target: 94,000 or less. The 131,816 snapshot must not ship.

---

## 1. Design intent

The office stays a quiet operations instrument. Five rules drive every decision.

1. **Task text is the content, status is the modifier.** The task is primary information, not a tooltip. Status stays functional: a rail, a glyph, a pose, a pulse.
2. **One annotation per agent.** Replace the square badge and the separate nameplate with one flat task tag. No bubble, no tail, no second label.
3. **Labels are screen-space; avatars are world-space.** Task text stays at a constant 12 px at every zoom, anchored to the feet. It never shrinks into illegibility and never becomes a billboard.
4. **Teams are peer rooms, never nested pods.** A parent and its descendants share one team room placed next to the workspace room. Depth is indentation, not nested boxes.
5. **Rename is one field, one save, one clear result.** A native dialog is acceptable if the budget allows it. An inline field is cheaper and keeps the agent context visible. The server owns the alias either way.

The current build breaks rules 2 and 4 on the floor: task bubbles have tails and uppercase headers, nameplates add a second label with decorative glyphs, and the team inspector duplicates the room. Those are the main design deltas.

---

## 2. Task visibility on the floor

### 2.1 Content model

The current contract already provides what is needed:

| Value | Current source | Rule |
| --- | --- | --- |
| Display name | `agent.name`, already alias-applied by the server | Use as is. Never append the id on the floor |
| Original name | `agent.originalName` | Used only by Rename and Reset |
| Task | `agent.currentTask` | Collapse whitespace, strip controls, trim |
| Task detail | `agent.taskDetail` | Inspector only, or a blocked reason in the tag header |
| Task kind | `agent.taskKind` | Inspector only |
| Status | `agent.status` | Drives rail, glyph, pose |
| Team role | `isLead`, `isSubagent`, `depth` | Drives the lead underline and depth indent |

Known fallbacks that must never appear as a floor task: `No active task`, `No task reported`, `No task reported.`, `Task finished`, `Task failed`, and any text equal to the display name case-insensitively.

The current engine invents `Task finished`, `Task failed`, `Needs input`, and `No active task`. Remove those from the floor. If there is no task, show the name line only. The inspector can keep honest phrases such as `No task reported.`

### 2.2 Camera tiers

`view.z` is the engine zoom. The tier is recomputed each frame and is not persisted.

| Tier | Condition | Agent tags | Room card |
| --- | --- | --- | --- |
| A, overview | `z < 0.85` | None, except the hovered or selected agent | 3 lines: name, counts, top task |
| B, floor | `0.85 <= z < 1.25` | All agents, collision-managed | 2 lines; a third task line when the room has more than 3 agents |
| C, close | `z >= 1.25` | All agents, wider limits | 2 lines |

Expected fit zooms from the current engine math:

| Viewport | Rooms | Approximate `z` | Tier |
| --- | ---: | ---: | --- |
| 1440x900 | 4 | 1.03 | B |
| 1440x900 | 6 | 0.68 | A |
| 390x844 | 4 | 0.44 | A |
| 320x700 | 4 | 0.34 | A |

The current build shows bubbles only for working, blocked, recent done, recent error, selected, and hovered agents. At 1440x900 with four rooms, idle agents have no task, so the floor still does not answer "what is each agent doing". The target shows a tag for every agent in tiers B and C, with idle tasks dimmed. The current build also switches to one line at `z < 0.62`, which starts to clip task meaning early; the tier A card is the better low-zoom answer.

### 2.3 Agent task tag anatomy

Draw in screen space after the world transform is restored. One object, two lines.

| Layer | Specification |
| --- | --- |
| Scrim | Flat `rgba(8, 13, 20, 0.92)`, radius 5, no blur, no gradient |
| Border | 1 px `rgba(236, 230, 218, 0.12)`; blocked raises it to amber 0.35 to 0.6 on a 1.6 s pulse |
| Status rail | 3 px wide, 1 px inset, full height minus 2, radius 1.5, status tone at 0.9; blocked pulses alpha, never moves text |
| Name line | 11 px, weight 700, `#b8b1a4`, one line, baseline middle |
| Status glyph | `!`, check, or cross at the right end of the name line, status tone, blocked and the 10 s done/error window only |
| Task line | 12 px, weight 600, `#ece6da` for working, blocked, done, error; `#b8b1a4` for idle; one line |
| Hover or selection | No new cyan outline. Hover raises scrim to 0.97 and widens the text. Selection stays on the floor ring |

Geometry:

- Desktop height 34: padding 4, name row 11, gap 1, task row 14, border.
- Mobile under 720: height 31, name 10, task 11.
- Width is content plus 9 left and 8 right; minimum 96; maximum 176 in tier B, 200 in tier C, 340 hover, 280 selection, capped at viewport width minus 24.
- Tag bottom is feet y minus lift minus 4. Lift is `34 * clamp(z, 0.9, 1.6)` seated and `42 * clamp(z, 0.9, 1.6)` standing.
- Clamp top to 64 px on desktop and 84 on mobile. Clamp x to 8 through `W - width - 8`.
- No tail. The old speech-bubble tail and the separate nameplate are removed.
- No uppercase header. The old `WORKING`, `BLOCKED`, `DONE · permission`, `LEAD`, and `SUB` header is removed. Status is the rail and glyph; team role is the underline and indent.
- No tag for leavers. Alpha follows the avatar otherwise.
- Tags receive the agent alpha so returns do not pop.

Contrast against the worst-case composite `#090e16` over the brightest floor tile `#111b2a`:

| Element | Pair | Ratio |
| --- | --- | ---: |
| Active task | `#ece6da` on `#090e16` | 15.56:1 |
| Idle task | `#b8b1a4` on `#090e16` | 9.08:1 |
| Name | `#b8b1a4` on `#090e16` | 9.08:1 |
| Working rail | `#5eead4` on `#090e16` | 13.07:1 |
| Blocked rail | `#fbbf24` on `#090e16` | 11.58:1 |
| Done rail | `#4ade80` on `#090e16` | 11.10:1 |
| Error rail | `#fb7185` on `#090e16` | 7.18:1 |
| Idle rail | `#94a3b8` on `#090e16` | 7.54:1 |

All pass WCAG AA. The current bubble text uses `#e4ecf5` at 11 px on `rgba(8,14,22,0.95)`, which also passes, but the uppercase mono header at 9 px is below the intended reading hierarchy and reads as generic chrome.

States:

| State | Tag |
| --- | --- |
| Working | Teal rail, paper task |
| Blocked | Amber rail, amber border pulse, `!` glyph, existing raised arm and floor ring |
| Done, first 10 s | Green rail, check glyph, paper task |
| Error, first 10 s | Pink rail, cross glyph, paper task |
| Idle | Slate rail, dim task |
| No task | Name only, no invented phrase |
| Hover | Wider limits, drawn last, no cyan |
| Selected | Always drawn last; floor ring and inspector carry selection |
| Leaving | Not drawn |

Collision and density:

- Claim room card rectangles first. Place tags by priority: selected, hovered, blocked, error, working, done, idle; then front-most feet y, then id.
- Skip a tag whose rectangle overlaps a claim by more than 0 px. Selected and hovered are exempt and drawn last.
- No hard per-room cap in tiers B and C. Collision is the cap. At 1440x900 with 4 rooms, 9 tags fit. A 6-agent room may skip two, but its card task line is visible because the room has more than 3 agents.
- Tier A draws no tags except hover and selection.
- Tags are part of the agent hit target. Check the stored tag rectangle after the body rectangle, with 3 px inflation. Clicking a tag opens the inspector.
- Cache measured widths keyed by name, task, limits, and font. Remeasure only when the key changes.

### 2.4 Room card anatomy

The current card is 34 px tall with name and count. Target:

| Line | Content | Style |
| --- | --- | --- |
| 1 | Base name, or `<base> / <root>` for a team | 12 px, weight 600, `#e2eaf4`; 28 code points maximum |
| 2 | `3 agents`, `2 here · 4 in 1 team`, `1 parent · 4 subagents`, plus ` · 3 levels` | 10 px mono, `#7f93a8` |
| 3 | Status dot plus top task, optional right-aligned `+N` | 12 px, weight 600, `#b8b1a4`; task 24 code points |

Line 3 rules:

- Pick the top task by status priority: blocked, error, working, done, idle; tie by display name, then id.
- `N` counts other agents with a task and a status of blocked, error, working, or done. Idle agents are not counted in `+N`.
- If the top agent has no meaningful task, omit line 3. Never print a fallback.
- Visible when `z < 0.85` or the room has more than 3 agents; hidden at `z >= 1.25`.
- Height 46 with line 3, 32 without. Baselines: name 15, counts 26, task 42.
- Width: `clamp(max(nameWidth, countWidth, taskWidth + suffixWidth) + 34, 140, 220)`.
- Clamp card x to `8 .. W - width - 8`. The current engine already clamps; keep it. At 320 px the old 220 width was the reason.
- With line 3, task starts at x plus 19 and has width minus 27 minus suffix. Suffix is right-aligned at x plus width minus 10.

Exact line 2 strings:

| Situation | Line 2 |
| --- | --- |
| Base, no teams | `3 agents`, `1 agent` |
| Base, one team, 2 local | `2 here · 4 in 1 team` |
| Base, two teams, 1 local | `1 here · 7 in 2 teams` |
| Team, no nesting | `1 parent · 4 subagents` |
| Team, one subagent | `1 parent · 1 subagent` |
| Team, 3 levels | `4 subagents · 3 levels` |

Current build uses only `N subagents` for a team. Add the parent count and levels. Singular and plural are exact. No `sub.`

### 2.5 Truncation and normalization

1. Replace CR, LF, tab, and whitespace runs with one space.
2. Strip C0, C1, zero-width, and `U+FEFF`.
3. Trim.
4. If it fits the pixel cap, keep it.
5. Otherwise cut to `limit - 1` code points. If inside a word, walk back up to 6 code points to the nearest space. Hard cut if none.
6. Trim a trailing space and append `U+2026`. Never three dots.
7. If still too wide, shorten one code point at a time to a floor of 8 plus the ellipsis.

| Context | Name | Task | Pixel cap |
| --- | ---: | ---: | ---: |
| Tier B tag | 18 | 26 | 176 |
| Tier C tag | 22 | 34 | 200 |
| Hover | 30 | 60 | 340 |
| Selected | 26 | 44 | 280 |
| Card task | n/a | 24 | card width minus 27 |
| Card name | n/a | 28 | 220 |

Use code points, not UTF-16 units. The current `truncate` and `wrapTask` helpers count code units, so an emoji can be split. Fix that in the shared helper.

### 2.6 Viewport density

| Viewport | Fit-all result | Rule |
| --- | --- | --- |
| 1440x900, 4 rooms, 9 agents | 9 two-line tags, no overlap; dense room gets a card task line | Flat scrim, 34 px, collision |
| 1440x900, 6 or more rooms | Cards with one task each, no tags | Tier A switch |
| 390x844, 4 rooms | 4 cards with one task; tap opens the sheet with the full task | No tags except selection |
| 320x700, 4 rooms | 4 cards, one task each; no horizontal overflow | 220 width cap plus x clamp |

The card is the mobile floor label. A 34 px tag over a 170 px pod at `z` 0.34 would cover the room and still be too small to read at a glance. One real task per room plus the sheet is the honest mobile hierarchy.

### 2.7 Accessibility

Canvas text is not exposed. Keep the hidden agent list and update its label:

`<display name>, <role>, <task or "No task reported">, <status>, in <room label>, <level or team lead>`.

- The room label is the full untruncated composed name.
- Level is omitted for base rooms and team roots; children get `level 2`, `level 3`.
- Do not put task text in the canvas aria-label. It would go stale.
- No `aria-live` on task text; hc titles change often.
- Reduced motion disables the blocked pulse and all tag motion.

---

## 3. Team rooms

### 3.1 Sources and contract

The current build detects teams from two sources, which is correct for this product:

1. **OpenCode sessions.** `server/opencode-sessions.ts` reads the OpenCode SQLite database best effort, walks descendant sessions, and maps them to office agents. This is the real "agent spawns subagents" case, because subagents inside OpenCode are sessions, not hc terminals.
2. **hc terminal parent.** The hc `Terminal` schema has `parent: string | null`, set once at start. Use it for terminal-spawned helpers and as a fallback when the OpenCode database is unavailable.

Rules:

- A session or terminal link only counts inside the same workspace and the same machine.
- A parent must be a visible agent. If the parent is a filtered shell or a finished terminal, the child is a root.
- Prefer the OpenCode session tree when both sources describe the same helper. Deduplicate by session id.
- The observer is best effort. Missing database, missing table, schema drift, or no `node:sqlite` must leave the dashboard exactly as it is today, with terminals only. Never show an error panel for a team source failure.
- Cap depth at 4 and subagents per team at 10, as `server/opencode-sessions.ts` already does. The floor cannot render an unbounded tree.

Current contract fields are the right ones. Do not add a second set:

| Type | Field | Use |
| --- | --- | --- |
| `Agent` | `parentId` | Inspector context and promotion |
| `Agent` | `depth` | Tag indent and level |
| `Agent` | `isSubagent` | Child styling |
| `Agent` | `isLead` | Lead underline |
| `Agent` | `subagentCount` | Card counts |
| `Agent` | `sessionId` | OpenCode correlation |
| `Agent` | `alias` | User display name |
| `Agent` | `originalName` | Reset target |
| `Workspace` | `kind` | `workspace` or `team` |
| `Workspace` | `parentAgentId` | Lead terminal id |
| `Workspace` | `archetype` | Interior style |
| `Workspace` | `agents` | Each agent exactly once |

This spec earlier proposed `teamOf` and `teamRootId`. The current names `parentAgentId` and the base workspace id are better because they are already in the server and the client. Use them.

### 3.2 Tree rules

All tree construction stays on the server.

1. Build agents as today, with alias applied.
2. Group terminals by base workspace.
3. Merge observed OpenCode sessions into the terminal that owns the root session.
4. Build a children map. A link counts only inside the same workspace and machine, and only if the parent is visible.
5. Detect cycles defensively; break them by treating members as roots.
6. A root with at least one descendant becomes one team room. All descendants flatten into that room with `depth` set.
7. Remove team agents from the base room. If the base still has local agents, emit it. If not, do not emit an empty base pod; the team label carries the workspace name.
8. If the root disappears while descendants remain, promote the earliest-created child. Keep the room id and grid slot. Rename the label and counts.
9. A team room exists only while it has a root plus at least one live descendant.

### 3.3 Naming and ordering

Target labels:

| Room | Line 1 | Example |
| --- | --- | --- |
| Base | `<workspace name>` | `sellercatalog` |
| Team | `<workspace name> / <root display name>` | `sellercatalog / checkout-fix` |
| Team, duplicate display name in the same workspace | `<workspace name> / <root id>` | `sellercatalog / t11` |

The current build uses `${lead.name} team`, for example `opencode-t11 team`. That loses the workspace context and reads like a generated label. Change it to `<workspace> / <root>`, which matches the existing `where` format `<workspace> / <tab>`. This is a server-only change, so it costs no dashboard bytes except the truncation cap.

Keep the base workspace name on the composed team label. Do not rename the `Workspace.name` for base rooms; the inspector header must still say `sellercatalog`, not the composed team name.

Ordering:

- Rooms: base rooms by `name` then `id`. Each base's teams immediately after, by `parentAgentId` ascending. Never by alias, so renaming does not reorder the office.
- Agents in a base: existing status rank, original name, id.
- Agents in a team: root first, then depth, then status rank, then original name, then id.
- Draw priority: selected, hovered, blocked, error, working, done, idle, then front-most y, then id.
- Keyboard `[` and `]` follow room array order.

### 3.4 Spatial model and hierarchy cues

- Peer pods on a flat grid: two columns on desktop, one on mobile. No nested boxes, no org chart, no cross-pod lines.
- A base and its teams are adjacent in reading order. No cluster packing. The label and shared accent carry the grouping.
- The parent exists only in the team room. Its old desk is released. No ghost desk.
- Team room inherits the base workspace accent. Hash the base id, not the team room id.
- Root: 12 x 2 room-accent underline under the name line. No `lead` word, no crown, no dot glyph.
- Subagent: tag indented 8 px per depth, capped at 16 px. A 1 px accent line from the avatar x to the tag left edge at 0.35 alpha, only when offset is greater than 2 px. No glyph.
- Current build uses a `●` prefix for lead and `↳` for subagent on a separate nameplate. Remove both. The underline and indent replace them, and the nameplate disappears into the tag.
- Current build adds a `Team` section with four grid fields and a subagent list. That duplicates the room and costs a large share of the overage. Keep one line in `.agent-meta`: `team lead` or `team <root> · level <n>`. Remove the section.

### 3.5 Scenarios

| Scenario | Rooms | Line 1 | Line 2 |
| --- | --- | --- | --- |
| Parent, no children | Base only | `sellercatalog` | `3 agents` |
| Parent plus 1 child, 2 other agents | Base plus team | `sellercatalog` / `sellercatalog / checkout-fix` | `2 here · 2 in 1 team` / `1 parent · 1 subagent` |
| Parent plus 5 children, parent only local | Team only | `sellercatalog / checkout-fix` | `1 parent · 5 subagents` |
| Nested, root plus child plus 2 grandchildren | Team | `sellercatalog / checkout-fix` | `3 subagents · 3 levels` |
| Two teams, 1 local left | Base plus 2 teams | `sellercatalog`, `sellercatalog / checkout-fix`, `sellercatalog / audit` | `1 here · 7 in 2 teams` |
| Root dies, children live | Team | New root name | Updated counts |
| All children finish | Base only | `sellercatalog` | `3 agents` |

### 3.6 Motion

| Event | Motion | Reduced motion |
| --- | --- | --- |
| Team appears | Pod alpha 0 to 1 over 200 ms | Instant |
| Grid reflow | Pods glide `ox`/`oy` over 240 ms ease-out | Instant |
| Parent moves base to team | 420 ms leaver fade in base; new avatar walks in from the team entrance | Instant |
| Subagents arrive | Entrance walk, 70 ms stagger per sorted index | Instant |
| Subagent leaves | Walk to entrance, 420 ms fade | Removed instantly |
| Team disappears | 200 ms ghost fade, then removal | Removed instantly |
| Camera | Auto-fit only when `userMoved` is false | Same, instant |

The current build already interpolates room positions? Check during implementation; if not, add the glide. It is the only new continuous motion.

### 3.7 Edge cases

- Cross-workspace or cross-machine parent: no team. The child is a normal agent. Do not draw a relationship the office cannot show.
- Hidden parent: child is a root.
- Parent finishes while children run: promote the earliest-created child.
- Alias change on a root: line 1 updates on the next state, room order does not.
- Duplicate root display names: fall back to the root id for line 1.
- Base with zero local agents: not emitted. No empty pod.
- Rooms count: teams count as rooms. If the owner wants a workspace-only count, that is a separate label, not a silent change.
- Empty state: a workspace with only teams is not empty.

---

## 4. Rename

### 4.1 Current build: native dialog with server aliases

The working tree already has a native `<dialog>` with:

- A `Rename` text button next to the agent name, disabled when no inspector.
- An `R` shortcut when the inspector is open and no text field is focused.
- A `showModal()` dialog with title `Rename agent`, a description, an input, a live counter, an error region, current and original names, Save, Cancel, and Reset alias.
- Server persistence through `POST /api/rename`, with 400, 404, 405, 409, and 415 handling.
- A `rename-live` status region, `aria-busy` during save, focus selection, backdrop click cancel, Escape cancel, and a close handler that restores focus.

Verdict: functionally complete and more robust than a local-only alias store. Two problems:

1. **Budget.** The dialog is one of the largest removable blocks. HTML, CSS, and client logic together are roughly 9 KB. The build is 31.8 KB over. The dialog alone is more than a quarter of the needed cut.
2. **Elevation.** It is a third elevated surface. It uses opaque `ink-850`, not glass, so it does not break the glass rule literally, but it does add a modal layer to an instrument that otherwise has one inspector.

Decision rule:

- Keep the dialog only if the rest of the budget plan lands at or below 100,000 without cutting a requirement. Given the current numbers, that is unlikely.
- Otherwise convert to an inline form inside the inspector and keep the server API. The inline version below preserves every behavior and saves roughly 6 to 7 KB.

Do not replace the server alias store with localStorage. Server aliases are better: they survive browser changes and the 409 conflict rule is real. The current `server/aliases.ts` is outside the budget and correct.

### 4.2 Entry points

| Input | Entry |
| --- | --- |
| Mouse | Click agent or tag, then `Rename` in the inspector |
| Touch | Tap agent or tag, then `Rename`; 44 px minimum |
| Keyboard | Tab to `Rename`, Enter; or `R` with the canvas or inspector focused |
| Screen reader | Hidden agent list, Enter, then `Rename` |

No double-click, no context menu, no long-press-only action. No hover-only control.

The current `R` handler is correct: it ignores typing targets, modifiers, repeat, and an open dialog. Keep it. Add `aria-keyshortcuts="R"` to the button so the shortcut is discoverable to assistive technology.

### 4.3 Flow and server states

| Step | Behavior |
| --- | --- |
| Open | Prefill the current display name, select it, show current and original, enable Reset only when an alias exists |
| Edit | Update the counter, clear the error on input, no canvas preview per keystroke |
| Save | Disable the field and buttons, set `aria-busy`, post to `/api/rename`, then close and toast |
| Cancel or Escape | Close without a request, return focus to `Rename`; during save, ignore Escape and backdrop |
| Reset alias | Post an empty name, then `Name reset to <original>` |
| Agent gone | Close, close the inspector, toast `Agent left the floor. Name not saved.` |
| Offline | Keep the dialog open, show an inline error; do not clear the input |

Server responses:

| Status | Meaning | Copy |
| --- | --- | --- |
| 200 | Saved | `Renamed to <name>` or `Name reset to <original>` |
| 400 | Invalid | `That name was not accepted. Use 1 to 32 characters and no control characters.` |
| 404 | Agent gone | `Agent left the floor. Name not saved.` |
| 405 | Old bridge | `The bridge does not accept renames yet. Update the server and try again.` |
| 409 | Duplicate | `Another agent is already named <name>. Pick a different name.` |
| 415 | Bad request format | `The bridge rejected the request format. Reload the page and try again.` |
| Network | Offline or bridge down | `The name was not saved. Check the bridge connection, then try again.` |

Uniqueness is server-enforced. Do not add a client-side duplicate check that can drift from the server. The current 409 path is correct.

### 4.4 Validation

| Case | Behavior | Copy |
| --- | --- | --- |
| Empty after trim | Inline error, focus retained | `Enter a name.` |
| More than 32 code points | Inline error | `Use 32 characters or fewer.` |
| Control characters | Strip silently, then validate | n/a |
| Unchanged value | Close with no request and no error | n/a |
| Equal to original while an alias exists | Save as the original name, which the server stores or clears per its rule; prefer the Reset path | `Name reset to <original>` |
| Duplicate | Server 409, inline error | See 4.3 |
| Offline | Inline error, dialog stays open | See 4.3 |

Current bug: `submitRename` rejects an unchanged value with `That is already the current name.` If the user opens Rename and presses Save, that is a no-op, not an error. Close the dialog with no request. Keep a real error only for empty.

Length: the input uses `maxlength="32"` in UTF-16 units while the counter and server count code points. An emoji name can hit the cap at 16 visible characters. Either set `maxlength="64"` and validate 32 code points, or accept the conservative cap and say `Up to 32 characters` in copy. Prefer the latter for simplicity; just do not claim a count the field does not allow.

### 4.5 Persistence

- Server file: `~/.local/state/herdr-iso-space/aliases.json` or `ALIASES_FILE`.
- Atomic tmp plus rename writes.
- Cap 500 aliases, 32 code points, agent id pattern validated.
- Aliases are global to this bridge, not per browser.
- Reset is a real clear, not a local hide.
- No localStorage alias map. The current build is right.

### 4.6 Focus and keyboard

Native dialog focus behavior is good, but verify these:

- Opening focuses and selects the input.
- Tab stays inside the dialog while modal. Native `<dialog>` handles this.
- Escape cancels; during pending it must not close.
- On close, focus returns to `Rename`, not to `body`. The current `close` handler checks whether the active element is inside the dialog and restores; verify in all browsers.
- Save success closes via `dialog.close()`, which restores focus to the invoker. Do not also call `focus()` and fight the native restore.
- `R` never fires while an input is focused.
- The dialog title is the accessible name; the description is linked.

### 4.7 Screen reader

| Moment | Announcement |
| --- | --- |
| Open | `Rename agent` dialog, description, `Display name` field with value selected, help `1 to 32 characters.` |
| Counter | `aria-hidden`, so it does not chatter |
| Save pending | `Saving name.` in the polite live region; `aria-busy="true"` |
| Save success | Toast `Renamed to <name>`; close |
| Reset | Toast `Name reset to <original>` |
| Error | Inline `role="alert"`; focus returns to the input |
| Cancel | Silent; focus to `Rename` |

Do not announce success twice. The current build has both a rename live region and a toast; make sure only one carries the success message, or the live region says `Saving name.` and the toast says the result.

Current copy fix: the description says `This changes the name shown here. The hc name stays the same.` Aliases are server-persisted and appear on every client. Change to `This changes the display name on the floor. The hc name stays the same.`

### 4.8 Inline fallback

If the budget plan requires removing the dialog, use this instead. It keeps the server API and all validation.

- The `Rename` button swaps the agent name row into an inline form directly under the head.
- The form contains the input, helper, error, Save, Cancel, and Reset alias. No title, no description, no current and original meta block, no counter. The heading above the form is the current agent name; the input placeholder is the original name.
- Focus moves to the input, selected. Escape cancels the form first, then the inspector on a second press.
- Save is async; disable the field and buttons; keep the form open on error.
- Focus returns to `Rename` on close.
- Copy: `Rename`, `Display name`, `1 to 32 characters.`, `Save`, `Cancel`, `Reset alias`, `Enter a name.`, `Renamed to <name>`, `Name reset to <original>`.
- HTML cost about 0.5 KB, CSS about 0.8 KB, client about 2.5 KB. Savings against the dialog: about 6.5 KB.

This is the recommended form if the build must fit under 100,000. It is also quieter and avoids a third elevated surface.

---

## 5. DOM, canvas, and token spec

### 5.1 Current dialog structure, reviewed

- `dialog#rename-dialog.rename-dialog`, labelled by `rename-title`, described by `rename-description`.
- `form#rename-form.rename-form`, `method="dialog"`, `novalidate`.
- `h2#rename-title.rename-title`, `Rename agent`.
- `p#rename-description.rename-description`.
- `div.rename-field` with `label` for `rename-input` and `input#rename-input.rename-input`, `maxlength="32"`, `autocomplete="off"`, `spellcheck="false"`, described by help and error.
- `div.rename-help-row` with help and `rename-counter`, counter `aria-hidden`.
- `p#rename-error.rename-error`, `role="alert"`, hidden.
- `dl.rename-meta` with current and original names.
- `div.rename-actions` with Save submit, Cancel button, Reset alias button.
- `p#rename-live.sr-only`, `role="status"`, polite.

Corrections:

- Do not use `method="dialog"` with an async submit unless the submit handler always prevents the default. The current handler does. Keep it, but the attribute is misleading; remove `method="dialog"` and close explicitly after success.
- Remove the `Rename agent` title duplication if the inline fallback is used.
- Keep the current and original meta only in the dialog version. Inline drops it.
- The Reset button is disabled without an alias. Keep.
- The counter is visual only. Keep `aria-hidden`.
- The error region is described by the input even when hidden. Fine.
- The dialog is opaque, not glass. Keep it that way if it stays.

### 5.2 Canvas layers

1. Pod caches, rack, edge pulse, agents, particles if kept.
2. Room cards, screen space, with the optional task line.
3. Task tags, screen space, priority and collision.
4. Selected tag, then hovered tag.

Delete `drawBadges` and `drawNameplates`. Replace `drawTaskBubbles` with the flat tag pass. The saved bytes pay for part of the tag pass.

### 5.3 CSS tokens for the inline form

Use existing tokens only. No new color.

| Selector | Properties |
| --- | --- |
| `.agent-name-row` | `display:flex; align-items:flex-start; justify-content:space-between; gap:8px; min-width:0` |
| `.rename-btn` or `.text-btn` | `min-height:32px` desktop, `44px` mobile; `font-size:11.5px`; `color:var(--paper-dim)`; border `var(--line)`; radius 6; hover `var(--paper)` and `var(--line-strong)` |
| `.rename` inline | `margin-top:10px; padding:10px; background:var(--ink-900); border:1px solid var(--line); border-radius:8px` |
| `.rename-input` | `width:100%; min-height:40px` desktop, `44px` mobile; `font-size:14px` desktop, `16px` mobile to prevent iOS zoom; `background:var(--ink-950)`; border `var(--line-strong)`; radius 6; `caret-color:var(--cyan)` |
| Invalid input | `border-color:var(--error)` plus the `role="alert"` text; not color alone |
| `.rename-help` | `font-size:11px; color:var(--paper-mute); margin-top:6px` |
| `.rename-error` | `font-size:11.5px; color:var(--error); margin-top:5px` |
| `.rename-actions` | `display:flex; flex-wrap:wrap; gap:8px; margin-top:8px` |
| Reset | Text button, `min-height:32/44`, `color:var(--paper-mute)`, underline, hover `var(--paper)` |

If the dialog stays, keep its current opaque styling and its 420 px width. Do not add glass.

### 5.4 Copy inventory

Keep or use:

- `Rename`, `Rename agent`, `Display name`, `1 to 32 characters.`
- `Save`, `Cancel`, `Reset alias`
- `Enter a name.`, `Use 32 characters or fewer.`
- `Renamed to <name>`, `Name reset to <original>`
- `Agent left the floor. Name not saved.`
- `team lead`, `team <root> · level <n>`
- `1 parent · 4 subagents`, `4 subagents · 3 levels`
- `2 here · 4 in 1 team`

Change:

- Dialog description: `This changes the display name on the floor. The hc name stays the same.`

Remove from the floor:

- `WORKING`, `BLOCKED`, `DONE`, `LEAD`, `SUB` uppercase headers.
- `Task finished`, `Task failed`, `No active task`.
- `●` and `↳` nameplate glyphs.

---

## 6. What not to add

- No speech bubbles, tails, chat bubbles, or callout pointers on task labels.
- No uppercase status headers or wide letter-spacing in the canvas.
- No separate nameplate under the avatar when the tag already carries the name.
- No decorative glyphs for lead or subagent. Use an underline and indentation.
- No duplicate team grid and subagent list in the inspector when the room shows the team.
- No nested room boxes, org-chart panels, or lines between pods.
- No progress rings, percentage chips, ETA chips, or turn counters on the floor.
- No glass or blur on tags or cards.
- No gradients, glow on every tag, or color-coded task text.
- No right-click menu, long-press-only action, double-click, or hover-only rename.
- No modal if the inline form fits the budget; no `window.prompt`. A native dialog is acceptable only when budgeted.
- No autosave per keystroke, no live canvas preview while typing.
- No local-only alias store that disagrees with the server.
- No auto-cycling camera, spotlight, ticker, activity feed, sound, confetti, or "AI" labels.
- No new font, icon library, or frontend dependency.
- No empty base pod and no `0 here` state.
- No sorting rooms or avatars by alias.

---

## 7. QA acceptance checks

### A. Budget and syntax

- A1: `wc -c public/index.html public/styles.css public/iso-engine.js public/app.js` is at most 100,000. Record the number in `QA.md`. Current 117,537 fails.
- A2: `npm run check` and `npm run build` pass.
- A3: `node --check public/app.js` and `node --check public/iso-engine.js` pass.
- A4: Search for U+2014 and U+2013 with `grep -RInP "\x{2014}|\x{2013}" public server docs README.md DESIGN.md AGENTS.md`. No match.

### B. Floor tasks

- B1: 1440x900, 4 rooms: every agent, including idle, has a readable tag. Compare each with the inspector.
- B2: No tag overlaps another, covers the top bar, or leaves the viewport.
- B3: 1440x900, 6 rooms: no tags, every card shows one task.
- B4: 390x844 and 320x700: one task per card, no overlapping tags, no horizontal overflow; tap opens the sheet with the full task.
- B5: Hover expands the tag and returns on leave. No cyan outline.
- B6: Selection draws the tag last and keeps the floor ring consistent.
- B7: A 140-character task ellipsizes once; the inspector shows all of it.
- B8: `No active task`, `Task finished`, and `Task failed` never appear on the floor.
- B9: Idle task text is dimmer than working task text.
- B10: Clicking a tag opens the inspector for that agent.
- B11: The hidden list announces display name, task, status, room, and level.

### C. Teams

- C1: Root without children: no team room.
- C2: Root plus one child: team line 1 `<workspace> / <root>`, line 2 `1 parent · 1 subagent`; base says `N here · 2 in 1 team`; parent appears once.
- C3: Root plus five children: `1 parent · 5 subagents`; all six avatars in the team; no duplicate.
- C4: Nested: `3 levels`; 8 px and 16 px indents; inspector says `level 2` and `level 3`.
- C5: Two teams: two rooms, base `in 2 teams`, stable order after rename.
- C6: Last child finishes: team fades, parent returns, no empty pod.
- C7: Root dies: earliest-created child promoted, room does not move.
- C8: Cross-workspace parent: child is a normal agent.
- C9: Missing OpenCode database: terminals only, no error panel.
- C10: Reduced motion: instant transitions, no ghost.

### D. Rename

- D1: Mouse: open agent, Rename, change, Save. Inspector, floor tag, room line 1, and hidden list update.
- D2: Reload and a second browser: the alias persists because it is server-side.
- D3: Keyboard: Tab to Rename, Enter, type, Enter. Escape cancels the form and returns focus; a second Escape closes the inspector.
- D4: Empty submit: `Enter a name.`, invalid state, focus retained, no request.
- D5: Unchanged submit: closes with no error and no request. Current build fails this.
- D6: Reset alias: only enabled with an alias; after reset, the original name returns everywhere.
- D7: Duplicate: server 409, inline error, dialog stays open. No duplicate alias is stored.
- D8: Offline: inline error, dialog stays open, input preserved.
- D9: Agent disappears mid-save: close, close inspector, `Agent left the floor. Name not saved.`
- D10: 390x844 and 320x700: Rename target 44 px, input 16 px, Save reachable with the keyboard open.
- D11: Screen reader: dialog name, description, field, counter silent, success once, error once.
- D12: If inline is adopted: form opens under the head, Escape cancels form first, focus returns to Rename.

### E. Visual and accessibility

- E1: No glass outside the top bar and inspector. Tags and cards are flat. The dialog, if kept, is opaque.
- E2: All new text meets 4.5:1. Spot-check section 2.3.
- E3: No horizontal overflow at 320, 390, or 1440.
- E4: Focus visible on Rename, input, Save, Cancel, Reset.
- E5: No focus trap in the inline form; native dialog trap only if modal.
- E6: Reduced motion disables pulses, fades, and glides.
- E7: No console error in mock, live, reconnect, or rename.
- E8: `/features` still passes its own checks.

### F. Regression

- F1: Fit all frames base and team rooms.
- F2: Pan, zoom, `[`/`]`, `0`, Escape work.
- F3: Copy, Center, Retry, empty, loading, error, reconnect work.
- F4: Card click focuses the room; tag click focuses the agent.
- F5: Rooms and status pills are correct with teams.

---

## 8. Byte plan from 131,816 to under 100,000

Measured at 01:54: HTML 9,528; CSS 25,072; engine 49,406; app 47,810. Overage 31,816. The target is 94,000 or less, so the required cut is about 37,800 bytes. The tag pass adds roughly 2,000 to 2,500, so the gross cut is about 40,000.

Cut candidates, estimated from the current blocks:

| Remove or merge | Estimated bytes | What is lost |
| --- | ---: | --- |
| Extra room interiors: `lab`, `library`, `studio`, and the bespoke `war-room` furniture. Keep one office archetype and use accent, label, and capacity for a team room | 8,000 | Visual variety only. The identity is one pod repeated, not five interiors. This is the largest discretionary block |
| Team inspector section: HTML grid and list, CSS, `teamContext`, `collectSubagents`, `findLead`, list rendering | 7,500 | The room and the one-line meta still show the team. No requirement is lost |
| Task bubbles, nameplates, and badges to flat tags: remove `drawBadges`, `drawNameplates`, tails, uppercase headers, and invented fallbacks; add flat two-line tags | 4,500 | No information is lost. The floor gets quieter and the engine shrinks |
| Rename dialog to inline: remove dialog markup, dialog CSS, dialog-only JS; keep the server API and validation | 6,500 | A modal becomes an inline field. All behavior survives |
| Remove top bar server metadata | 1,200 | Hostname, uptime, hc version leave the HUD |
| Remove inspector progress block | 1,700 | Progress is rarely reported and is not a requested feature |
| Remove the Features link | 560 | Secondary link only; `/features` remains |
| Remove typing particles and rack LED animation | 2,200 | Working still reads from the tag, lit monitor, and pose |
| Join `app.js` newlines | 1,600 | Denser diffs, same behavior |
| Merge duplicate CSS status declarations and one-off rules | 2,000 | No visual change |
| Trim verbose alias error branches and duplicated helpers | 800 | Same states, fewer strings |
| Trim lounge, desk, and hair detail | 1,200 | Atmosphere only |
| **Total** | **37,760** | |

131,816 - 37,760 = 94,056 before tag additions. The tag pass adds about 2,200, landing near 96,300. That is under the cap with 3.7 KB of headroom. If the owner wants more margin, take the legacy clipboard fallback only when the deployment is HTTPS, or trim another 1 KB of CSS.

Important: the largest cut is not a feature. The four extra room archetypes are the most expensive discretionary visual in the build. They are charming, but they are not requested, they dilute the one-room identity, and they cannot coexist with a 100 KB cap that also has to carry task labels, team logic, and rename. Keep one office interior and make the team room the same interior with a different accent and a `Team` label. If the archetypes are non-negotiable, the cap must rise or one of the three requirements must go.

If the owner keeps the dialog, the team inspector, and the archetypes, the build cannot fit. The choice is then:

1. Raise the dashboard budget above 100,000, or
2. Drop the server-backed alias feature or the team room feature, which is not acceptable, or
3. Keep the features and remove the task tags, which violates requirement 1.

The clean path is to keep all three requirements and cut duplicate and unrequested surfaces: the archetypes, the modal, the team inspector, the nameplates, and the bubbles. The floor is the product; the inspector is the detail; the modal and the extra interiors are optional.

Implementation order:

1. Collapse the archetypes to one office and one plain team variant. Measure.
2. Remove the team inspector section and keep the one-line team meta. Measure.
3. Replace bubbles, nameplates, and badges with flat tags. Measure.
4. Convert the dialog to inline, keep `POST /api/rename`. Measure.
5. Remove server meta, progress, Features link, particles, and rack LEDs. Measure.
6. Join `app.js` newlines and consolidate CSS. Measure.
7. Run `npm run check`, build, and the full QA matrix.

Never use a minifier dependency or a build-time rewrite of `app.js` and CSS. Raw files, `wc -c`, and a ledger in the PR.

---

## 9. Open decisions

1. **Room archetypes.** `lab`, `library`, `studio`, and the bespoke `war-room` cost the largest discretionary block in the engine. Collapse to one office and one plain team variant, or raise the cap. This decision comes before the others.
2. **Modal or inline.** The modal is built and accessible, but it is one of the largest cuts needed to reach the cap. Approve the inline conversion, or raise the cap.
3. **Team inspector.** The section duplicates the team room. Approve removing it and keeping the one-line `team lead` or `level` meta.
4. **Room naming.** Current `<lead> team`; target `<workspace> / <lead>`. The target is server-only and costs no dashboard bytes. Confirm.
5. **Duplicate aliases.** The server rejects duplicates with 409. This is stricter than the local-only design and probably right. Confirm that users cannot give two different agents the same display name.
6. **Rooms count.** Team rooms count in the top bar. Confirm, or add a separate workspace count.
7. **Empty base.** Do not render an empty base pod when all agents are in a team. Confirm.
8. **OpenCode database.** The session observer is best effort and reads a local SQLite file. Confirm that a missing database should silently fall back to terminals, with no warning in the HUD.
9. **hc parent confirmation.** Verify with one real spawn that `parent` is present in `hc get --json` and the event payload, and that it is not needed when the OpenCode session tree already covers the child.

---

## 10. Reconciliation with the current working tree

| Current piece | Verdict | Action |
| --- | --- | --- |
| Extra room archetypes `lab`, `library`, `studio`, `war-room` | Remove | One office and one plain team variant; recover the largest discretionary block, about 8 KB |
| Server alias store and `/api/rename` | Keep | It is better than local aliases and outside the budget |
| Rename dialog | Replace if needed | Convert to inline to recover about 6.5 KB; keep every state and error |
| `Rename` button and `R` shortcut | Keep | Add `aria-keyshortcuts="R"`; fix the unchanged-value error |
| Team rooms from OpenCode sessions and hc parent | Keep | Correct data model; keep the best-effort fallback |
| Team room name `<lead> team` | Change | Use `<workspace> / <root>` |
| Team inspector section | Remove | Replace with one meta line; recover about 7.5 KB |
| Task bubbles with tails and uppercase headers | Replace | Flat two-line tags, no tail, no uppercase |
| Nameplates with `●` and `↳` | Remove | The tag carries the name; the root underline and depth indent carry hierarchy |
| `Task finished` and `Task failed` floor copy | Remove | Show the real task or the name only |
| Room count `N subagents` | Change | `1 parent · N subagents`, plus levels |
| Room card with no task line | Change | Add the third line at tier A and in dense rooms |
| Canvas task tags only for active agents | Change | All agents in tiers B and C, idle dimmed |
| Canvas clamp and room x clamp | Keep | Already correct |
| Server metadata, progress, Features link | Remove | Budget cuts; none is a stated requirement |
| Particles | Remove | Working state remains legible without them |
| Design doc and QA | Update | This document, plus the checks in section 7 |

The shortest path to a shippable build is top to bottom in that table: keep the server work, simplify the floor, remove the duplicate inspector, and make the rename cheap. That preserves all three owner requirements and brings the dashboard back under the cap.
