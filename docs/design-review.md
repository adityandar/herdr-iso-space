# Design review: floor tasks, team rooms, rename, scene

Status: review only. No source file or existing doc was edited. No commit or push.

Fixes applied after this review: compact cards now show the top active task, the mobile minimum zoom is 0.24, an unchanged rename closes quietly, compact team labels preserve the ` / ` separator with a middle ellipsis, the HUD uses `Rooms 6 · 2 teams`, the team block is titled `Context`, team counts use a neutral tone, done/error tasks are no longer dimmed, and the inspector and hidden list strip `Finished:` / `Failed:` prefixes.

Evidence: live mock at http://127.0.0.1:7428, Playwright at 1440x900, 390x844, and 320x700, the supplied screenshots, fresh screenshots in `/tmp/opencode/review/`, and the live WebSocket payload. Budget check:

| Check | Result at review time |
| --- | --- |
| `npm run check:assets` | PASS |
| Raw | 118,923 of 125,000 bytes |
| Gzip | 35,043 of 40,000 bytes |
| Headroom | 6,077 raw, 4,957 gzip |

The build fits the current budget. The older 100 KB plan in `docs/design-subagent-rooms.md` is superseded by the 125 KB rule in `AGENTS.md`; do not apply its cuts.

---

## 1. Task hierarchy

**Desktop passes. Mobile does not.**

At 1440x900 with 6 rooms (`z` about 0.68), the overview shows six room cards. Each card has the room name, archetype and count, and a task line with a status dot and a `+N` suffix. The team cards show `1 parent · N subagents`. There are no agent tags at this zoom, as intended.

At close zoom, the tags are flat: status rail, name line, task line. No tail, no uppercase header, no separate nameplate. The selected tag is drawn last. The old `drawBadges` function is not called. This matches `AGENTS.md` and the flat-tag target in the design doc.

The floor never invents a task. `floorTask()` strips controls, known fallbacks such as `No active task` and `Task finished`, and `Finished:` / `Failed:` prefixes. A room with only idle agents has no task line, which is honest.

The mobile failure is specific. In `src/iso-engine.js`, `drawLabels()` computes:

`showTask = task && (z < .85 || agents.length > 3) && z < 1.25 && (!compact || rooms.length <= 4)`

At 390 and 320, `compact` is true because `W < 480`, and the mock has 5 or 6 rooms, so `rooms.length <= 4` is false. The task line is always suppressed. At the same time, `drawTaskBubbles()` suppresses all agent tags when `z < 0.85` except the selected or hovered agent. The result is zero task text anywhere on the floor at mobile fit-all.

Measured live at both widths: the canvas contains the room names and counts (`office · 1 agent`, `1 parent · 1 subagent`, and so on) but no task strings. The task is only in the inspector. This is a release blocker for requirement 1.

Remaining defects:

| Severity | Defect |
| --- | --- |
| High | 320 and 390 fit-all show no task text on the floor. Compact cards suppress the task and overview suppresses agent tags. |
| Medium | Compact team cards truncate the lead: `research-notes / openc…`. The card is the only floor place to identify the lead, so the team identity is incomplete. |
| Low | Done and error tasks are dimmed during the 10 s hold (`dim` includes `done` and `error` while `t < badgeUntil`), while the spec says paper task with a check or cross. |
| Low | Floor-tier task text is 11 px (`SANS_TASK`), not the 12 px in the spec. Contrast is still 15.6:1 and the screenshot reads fine. |
| Low | The inspector and the hidden agent list still show `Finished: ...` and `No active task`; the floor strips them. The copy deck keeps outcome separate from task. |
| Low | The selected tag name turns cyan, adding a second cyan selection cue beyond the floor ring. |
| Low | The team count line uses `#8ec5d8`, a teal close to the working status color. Status colors should stay functional. |

---

## 2. Team rooms

**Pass.**

The live payload shows the team room as a peer room with `kind: "team"`, `name: "atlas-ops / opencode-m1"`, `parentAgentId`, and the lead plus its descendants. The base `atlas-ops` room contains only `codex-m2`. The parent is not duplicated or orphaned. The second team (`research-notes / opencode-m9`) behaves the same way. No team room is empty.

At close zoom the war room reads correctly: a large table, the lead near the head, a subagent beside the table, a whiteboard, a pantry nook, and the room plate on the front edge. The plate says `atlas-ops / opencode-m1` and `1 parent · 1 subagent`. The room accent is a war-room amber, which distinguishes the team pod from the blue base pod.

The team inspector section is present and works: `Team role: Lead`, `Reports to: Top level`, `Subagents: 1 total`, `Session: ses_mock_atlas_root`, and a `Calm Island` subagent row. It was kept for the budget and is acceptable. It does duplicate the room card, but it is not a defect for this review.

The hidden agent list also exposes the team correctly: `opencode-m1 ... in team room atlas-ops / opencode-m1, leads 3 subagents` and `Clever Knight ... reports to Calm Island`. Nested reporting is clear.

Remaining team findings:

| Severity | Finding |
| --- | --- |
| Medium | On compact cards the team lead truncates before the distinguishing part. Fix the label, not the room. |
| Low | The lead's `Now` says `No active task` while a subagent is working. It is true for the lead, but the team task is only visible in the room card and the team list. Consider `1 subagent working` in the lead's Now block. |
| Low | The section heading is `Team`, but the block also carries `Session` and `Reports to`. The copy deck recommends `Context`. |
| Low | The team count text uses teal; see the status-color note above. |

The mock cycles team size every few seconds, so counts in different screenshots do not always match. That is simulator behavior, not a team bug.

---

## 3. Rename

**Pass with one state bug.**

The flow is one clear action: a visible `Rename` button next to the agent name, a native dialog, the current name selected, current and original names, Reset alias only when an alias exists, Save, Cancel, and a clear error region. The dialog is opaque, not glass, and it fits the budget. `aria-keyshortcuts="R"`, `enterkeyhint="done"`, and the `R` shortcut are present.

Verified live at 320 and 390:

- The dialog opens as a bottom sheet, fits the viewport, and focuses the input with the text selected.
- Escape closes the dialog and returns focus to `Rename`; the inspector stays open.
- The input is 44 px and 16 px on mobile, and the buttons are 44 px.
- At 320 the dialog is 320x436, bottom at 700; at 390 it is 390x421, bottom at 844. No clipping in the headless viewport.

Remaining mismatch:

| Severity | Finding |
| --- | --- |
| Medium | Saving the unchanged name shows `That is already the current name.` and keeps the dialog open. Opening Rename and pressing Save is a no-op, not an error. Close quietly, or disable Save while the value is unchanged. |
| Low risk | The 320 dialog is full height. With a real soft keyboard, the action row could be covered. Enter still submits, and the input is at the top, so this is a risk rather than a confirmed defect. |

No other rename mismatch. The server-backed alias, 409 duplicate handling, 404 vanished agent, offline error, and Reset alias paths are correct.

---

## 4. 320 and 390 layout

| Area | Result |
| --- | --- |
| HUD overflow | No horizontal overflow. At 320 the top bar is 68 px, the room stat and connection chip do not overlap, and the pills fit on the second row. At 390 the top bar is 70 px. |
| HUD copy | `Rooms 6 2 teams` has no separator and reads as a run-on value. `Rooms 6 · 2 teams` is clearer. Low. |
| Compact cards | 30 px tall, 178 px wide, 11 px name and 9 px count. Legible, but no task line (High) and the team lead truncates (Medium). |
| Fit-all framing | At 320 the last pod is cropped under the controls; all card labels are visible because `by` is clamped. At 390 the last pod sits close to the controls. The room is labeled, so comprehension survives, but the scene looks unfinished. Medium. |
| Inspector | 68dvh bottom sheet, scrolls, safe areas respected. The team section may sit below the fold; that is expected. Pass. |
| Rename sheet | Fits at both widths, input 44/16, actions 44. Pass, with the keyboard risk noted. |

The 320 crop is caused by `fitAllView()` clamping `z` to a minimum of 0.3. With 6 rooms in one column, the room bounds need a smaller zoom than 0.3. The card labels are clamped above the controls, so the cost is the pod crop, not lost text.

---

## 5. Scene identity

**The five rooms are distinguishable at fit-all, but the office is the plainest.**

Read at 1440:

- Office: blue-gray floor, desk pod, whiteboard, pantry table. Reads as an office.
- Lab: teal floor, bench row, rack. Reads as a lab.
- Studio: purple floor, lounge, plants, desk. Reads as a studio.
- Library: brown floor, tall shelves. Reads as a library.
- War room: dark floor, large table, whiteboard, pantry nook. The strongest archetype.

The differences are carried mostly by floor color and furniture silhouette. At fit-all the avatars are too small to read, so the room cards do the work. The war room reads best; the office and studio are closest to a generic desk room. The pantry corner is visible in each room but is not always archetype-specific.

What looks odd:

- The war room table is large and clear, but the selected lead's short name-only tag sits over the table and can be mistaken for a separate nameplate. It is the flat tag with no task, which is correct, but it reads as a label because the lead has no task.
- A room with only idle agents has no task line, so its card is two lines and looks emptier than its neighbors. This is honest, not a bug.
- At 320 the last pod is cropped by the controls, which weakens the diorama.

The single highest-value fix is not more scene art. It is the compact card task line (F1). If the question is limited to scene art, add one stronger archetype cue to the office and studio at the front edge, within the 6 KB raw headroom. Do not add more furniture; the floor already has enough.

---

## 6. Verdict and fixes

**PASS WITH FIXES. Desktop passes. Mobile task visibility is a release blocker.**

| Priority | Fix | Severity | Cost |
| --- | --- | --- | --- |
| 1 | On compact cards (W < 480), show the top task in line 2 when a task exists, with the status dot, and fall back to the archetype and count when there is none. Keep the 30 px height. This restores requirement 1 at 320 and 390 without new vertical space. | High | Small, mostly a condition and text swap |
| 2 | Fix the 320 fit crop. Lower the mobile minimum zoom from 0.3 to about 0.24, or reduce the mobile cell height or top and bottom padding, so all 6 pods and cards sit above the controls. Verify at 320x700. | Medium | Small constant or layout change |
| 3 | Make Save with an unchanged name close quietly, or disable Save until the value changes. Keep the empty-name error. | Medium | Tiny |
| 4 | Keep the lead readable on compact team cards. Use a middle ellipsis such as `research… / opencode-m9`, the lead id, or a two-line name if the card height allows. | Medium | Small |
| 5 | Copy and color polish: `Rooms 6 · 2 teams`; separate the outcome from the task in the inspector and hidden list; do not use the working-adjacent teal for the team count; use `Context` for the team block. | Low | Small |

Do not spend the remaining 6 KB on more room furniture. The budget is adequate, but the first fix is a requirement, not a polish item.

---

## Doc drift

The implementation follows the newer `AGENTS.md` and the final note in `docs/design-subagent-rooms.md`. Three docs are behind:

- `docs/feature-contract.md` says the team room name is `<lead> team`. The implementation uses `<workspace> / <lead>`, and the base workspace name is visible in the plate. `AGENTS.md` agrees with the implementation. The contract's war-room rule is implemented and is not drift.
- The same file's engine section asks for task bubbles above every working or blocked agent and a nameplate at `z >= 1.1`. The implementation uses room cards at overview and flat tags at floor and close, with no nameplate. `AGENTS.md` is the newer contract.
- `docs/design-subagent-rooms.md` sections 0 and 8 still argue for a 100 KB cap and recommend removing the rename dialog, the team section, and the extra archetypes. The final note says the 125 KB rule kept them. The earlier budget section is obsolete.
- `docs/copy-subagent-rooms.md` still shows an `opencode-t11 team` plate and recommends `Context` over `Team`; only the heading recommendation is not yet applied.

Update those docs in the same change that applies the fixes. Do not change code or docs in this review.

## 7. Follow-up 1.2.0

The team room is now a connected wing of the base office. Desktop draws a lit walkway from the base room's right corner to the wing's left corner; 320 and 390 stack the wing below with a vertical walkway. The base space name is painted on the wall of both pods. This makes the relationship physical rather than only textual, and keeps the room cards as the readable overview layer.
