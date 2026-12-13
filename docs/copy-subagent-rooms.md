# Copy deck: task visibility, team rooms, agent rename

Copy for the three in-progress features, aligned with the current DOM in `public/index.html`, the logic in `public/app.js`, and the contract in `server/types.ts`. Written against the voice in `DESIGN.md`, `public/index.html`, `public/app.js`, and `README.md`.

Rules applied throughout:

- English, sentence case for labels, titles, buttons, and toasts.
- No em dash or en dash characters. No exclamation marks.
- No metaphors, no "orchestrate", "seamless", "supercharge", no "Oops" or "Something went wrong".
- Plain, specific labels. Existing terms stay: Room, Workspace, Agent, Working, Needs input, Idle, Done, Error, Copy command, Fit all, Center, Last active, Turn, Progress, Now, Team role, Reports to, Subagents, Session.
- Numerals for counts. Explicit one and other strings, never "1 agents".
- Task text is agent content. Never rewrite it. Collapse whitespace and truncate only.
- Machine values (ids, paths, commands, counts, levels) render in the existing mono stack. The strings below stay plain.
- Strings marked KEEP must be copied byte for byte, including punctuation.
- `{braces}` mark runtime values. `{countLabel}` means an already pluralized label such as `4 agents` or `3 subagents`.

What this deck changes from the current DOM:

| Current | Proposed | Why |
| --- | --- | --- |
| `2 team` in the top bar | `2 teams` | The count needs a plural. |
| `Auth` kind tag | `Sign in` | Plain language. |
| `Team` section heading | `Context` | The section also carries session context for a terminal with no team. |
| `Reset alias` | `Reset to original` | Alias is the code word. The user is resetting a name. |
| `hc name` in the rename description | `original name` | True for terminals and for OpenCode subagents. |
| `That name was not accepted. Use 1 to 32 characters and no control characters.` | Specific validation plus `That name was not accepted. Use 1 to 32 characters.` | Do not expose control characters. The client prevents them. |
| `(status 500)` in the rename error | No status code | The operator cannot act on a raw code. Log it, do not print it. |
| Unlabeled relative time in the task head | Visible time, announced as `Updated 8s ago` | A bare `8s ago` has no context for a screen reader. |
| `Parent left the floor` | `Lead left the floor` | The visible role word is Lead. |
| Disabled `Reset alias` with no reason | `No custom name to reset` description | A disabled control needs a reason. |

Coverage of the brief:

| Brief item | Section |
| --- | --- |
| Room labels and counters, normal, team, nested | 3 |
| Task states on the floor and in the inspector | 4 |
| Inspector parent, team, subagent, session context | 5 |
| Rename menu, validation, success, reset, SR | 6 and 9 |
| Empty, loading, error states | 7 |
| Mobile character limits and aria variants | 8 and 9 |

## 1. Terms and count model

| Term | UI word | Meaning | Never say |
| --- | --- | --- | --- |
| Workspace | Room (floor), Workspace (inspector eyebrow) | One hc workspace, drawn as one room pod | Space, zone, map |
| Team room | Team room, room name ends in `team` | The room owned by one lead terminal, holding the lead and its subagents | Squad, crew, hub |
| Lead | Lead (visible), parent agent in aria only | The terminal that owns a team room and spawned the subagents | Boss, owner, master |
| Subagent | Subagent | An OpenCode session spawned under a lead, at level 2, 3, or 4 | Child, worker, minion |
| Terminal | Terminal | A top level hc terminal with no team and no subagent role | Root, host |
| Level | Level | Nesting depth as the user sees it. A top level agent is 1, its subagent is 2 | Tier, generation, depth (in the UI) |
| Alias | Custom name (menu copy), `alias` (code and API only) | A user-set display name stored by the bridge | Nickname, label |
| Task | Task, shown under `Now` | The latest task string hc or OpenCode reports for one agent | Job, mission, prompt |
| Task outcome | Finished, Failed | The result of the last task, separate from agent status | Success, crash |

Count model. Every number below is live. Do not count an agent twice in the same number.

| Where | Counts | Example |
| --- | --- | --- |
| Workspace room plate | Agents in that room | `office · 4 agents` |
| Team room plate | Subagents under the lead. The lead is the room owner and is not in this number | `3 subagents` |
| HUD Rooms | Every room on the floor, workspace and team | `6` |
| HUD teams span | Team rooms, a subset of Rooms | `2 teams` |
| HUD status pills | Every live agent once, leads and subagents included | `5 working` |
| Inspector Team role | Lead, Subagent at level N, or Terminal | `Subagent · level 2` |
| Inspector Subagents | Agents spawned by the selected lead, with status counts | `3 total, 1 needs input` |
| Document title | Every live agent once, subagents included | `5 agents · Herdr Space` (KEEP pattern) |

A team room holds the lead and every subagent below it. Subagents do not get their own rooms. The hierarchy is inside the team room and repeated in the inspector, so the plate only needs the room name and the subagent count.

The team room plate says `3 subagents`, not `4 agents`, because the lead is named in the room title (`opencode-t11 team`) and sits at the head of the table. The HUD pills count the lead too, so the floor and the pills agree on the headcount.

## 2. Data the copy needs

The strings assume these fields exist in the normalized state. They match `server/types.ts`.

| Field | Type | Fallback |
| --- | --- | --- |
| `workspace.kind` | `workspace` or `team` | `workspace` |
| `workspace.archetype` | `office`, `lab`, `studio`, `library`, `war-room` | `office` |
| `workspace.parentAgentId` | string or null | null |
| `agent.parentId` | string or null | `Top level` |
| `agent.depth` | 0 for a terminal, 1 to 4 for a subagent | 0 |
| `agent.isSubagent` | boolean | false |
| `agent.isLead` | boolean | false |
| `agent.subagentCount` | number | 0 |
| `agent.sessionId` | string or null | `Not reported` |
| `agent.taskDetail` | string or null | hidden |
| `agent.taskKind` | `permission`, `question`, `auth`, or null | hidden |
| `agent.alias` | string or null | The original name |
| `agent.originalName` | string | The hc name or session label |

Task state is derived from `status` and the task text. There is no separate field.

| Derived state | When |
| --- | --- |
| Working | `status: working` |
| Blocked | `status: blocked` |
| Idle | `status: idle` |
| Finished | `status: done` |
| Failed | `status: error` |
| No task | `currentTask` is empty or whitespace |

If a field is missing, use the fallback. Do not invent copy for a field that does not exist.

## 3. Room labels and counters

Plate layout by room kind:

```
Workspace room
katalogin-web
office · 4 agents

Team room
opencode-t11 team
3 subagents
```

| Key | String | Where | Notes |
| --- | --- | --- | --- |
| `rooms.label.name` | `{name}` | Plate line 1 | Workspace name, or `{lead} team` for a team room. Existing engine truncation at 22 characters plus `...`. Do not raise it. |
| `rooms.label.unnamed` | `Untitled workspace` | Workspace plate fallback | KEEP in sync with the inspector. 18 characters. |
| `rooms.place.office` | `office` | Workspace count prefix | 6 characters. |
| `rooms.place.lab` | `lab` | Workspace count prefix | 3 characters. |
| `rooms.place.studio` | `studio` | Workspace count prefix | 6 characters. |
| `rooms.place.library` | `library` | Workspace count prefix | 7 characters. |
| `rooms.place.warRoom` | `war room` | Workspace count prefix | 8 characters. |
| `rooms.count.workspace.one` | `{place} · 1 agent` | Workspace plate line 2 | `lab · 1 agent` is 13 characters. The separator is a middle dot, not a hyphen. |
| `rooms.count.workspace.other` | `{place} · {count} agents` | Workspace plate line 2 | `war room · 12 agents` is 20 characters. |
| `rooms.count.team.one` | `1 subagent` | Team plate line 2 | 10 characters. |
| `rooms.count.team.other` | `{count} subagents` | Team plate line 2 | `12 subagents` is 12 characters. |
| `rooms.aria.workspace` | `{name}, {place}, {countLabel}` | Accessible room label | Example: `katalogin-web, office, 4 agents`. |
| `rooms.aria.team` | `{name}, team room, 1 lead, {countLabel}` | Accessible room label | Example: `opencode-t11 team, team room, 1 lead, 3 subagents`. |
| `rooms.title.workspace` | `{name}, {place}, {countLabel}` | Hover title on the plate | Hover only. Not the accessible name. |
| `rooms.title.team` | `{name}, 1 lead, {countLabel}` | Hover title on the plate | Example: `opencode-t11 team, 1 lead, 3 subagents`. |
| `hud.rooms.label` | `Rooms` | Top bar stat label | KEEP. |
| `hud.rooms.teams.one` | `1 team` | Top bar span after the Rooms number | 6 characters. |
| `hud.rooms.teams.other` | `{count} teams` | Top bar span after the Rooms number | `2 teams` is 7 characters. |
| `hud.rooms.title.plain` | `Rooms: {rooms}` | Top bar stat title and aria-label when there are no team rooms | 7 characters plus the number. |
| `hud.rooms.title` | `Rooms: {rooms}, team rooms: {teams}` | Top bar stat title and aria-label when there is at least one team room | 21 characters plus the numbers. |
| `hud.pills.aria` | `Agent status, subagents included` | aria-label on the status pill list | KEEP the current value. 32 characters. |

Notes:

- `{place}` is the mapped label from `rooms.place.*`, not the raw archetype value. A raw `war-room` renders `war room`.
- The `Rooms` number includes every room. The team span is a subset, not an addition. `Rooms 6` with `2 teams` means six rooms, two of which are team rooms.
- Renaming a lead changes the team room name, because the name is built from the lead display name. This is expected. The room id stays stable.
- A team room that loses all its subagents stops being a team room and returns to the workspace grouping. Do not show `0 subagents`.

## 4. Task visibility

The floor bubble shows the task above the agent. The inspector shows the full task in the `Now` block. The two must agree on the task text, but the floor may truncate.

### 4.1 Floor bubbles

| State | Bubble | Rule |
| --- | --- | --- |
| Working, task reported | `{task}` | No prefix. The status badge says Working. |
| Working, no task | `No task reported` | Only for a working agent. 16 characters. |
| Blocked, permission | `Permission: {task}` | Uses the specific kind when hc reports one. |
| Blocked, question | `Question: {task}` | Same. |
| Blocked, auth | `Sign in: {task}` | Same. |
| Blocked, no kind | `Needs input: {task}` | Fallback. |
| Blocked, no task | no bubble | The amber badge and pulsing edge already say it. |
| Idle, task reported | no bubble | The floor stays calm. Inspector label `Last task`. |
| Idle, no task | no bubble | The inspector shows `No task reported.` |
| Finished | `Finished: {task}` | 10 seconds, matching the done badge. |
| Failed | `Failed: {task}` | 10 seconds, matching the error badge. |

Keys:

| Key | String | Where | Notes |
| --- | --- | --- | --- |
| `tasks.bubble.working` | `{task}` | Floor bubble | 44 characters on desktop, 24 in compact mode. |
| `tasks.bubble.blocked.permission` | `Permission: {task}` | Floor bubble | Prefix takes 12 characters. |
| `tasks.bubble.blocked.question` | `Question: {task}` | Floor bubble | Prefix takes 10 characters. |
| `tasks.bubble.blocked.auth` | `Sign in: {task}` | Floor bubble | Prefix takes 9 characters. |
| `tasks.bubble.blocked` | `Needs input: {task}` | Floor bubble fallback | Prefix takes 13 characters. |
| `tasks.bubble.finished` | `Finished: {task}` | Floor bubble, 10 seconds | Prefix takes 10 characters. |
| `tasks.bubble.failed` | `Failed: {task}` | Floor bubble, 10 seconds | Prefix takes 8 characters. |
| `tasks.bubble.empty` | `No task reported` | Floor bubble, working agent with no task | No period on the floor. 16 characters. |
| `tasks.bubble.truncate` | `{text}...` | Truncation rule | Three ASCII dots. Truncate at code point boundaries. |

### 4.2 Inspector task block

The block heading stays `Now`. A state or kind tag sits next to it. The time sits on the right.

```
Now                    Permission        8s ago
Choose a migration path
Waiting for approval on the database migration.
```

Tag rules, in priority order:

| Condition | Tag | Notes |
| --- | --- | --- |
| Blocked with a kind | `Permission`, `Question`, or `Sign in` | Amber. The kind tag is the reason the agent stopped. |
| Done | `Finished` | Green. The task outcome, not the agent status. |
| Error | `Failed` | Red. |
| Idle with a task | `Last task` | Mute. The task is stale but still useful. |
| Working | hidden | The working state is already visible. |
| No task | hidden | The empty string does the work. |

The tag color follows the state: amber for blocked, green for finished, red for failed, mute for last task. The current `.kind-tag` is always amber, so add state variants before shipping.

The task time and the meta grid `Last active` use the same `lastActiveMs` value. Keep one of them if the duplication feels noisy. Never show two different relative times for the same event.

Keys:

| Key | String | Where | Notes |
| --- | --- | --- | --- |
| `tasks.heading` | `Now` | Inspector task heading | KEEP. 3 characters. |
| `tasks.tag.permission` | `Permission` | Kind tag | KEEP. 10 characters. |
| `tasks.tag.question` | `Question` | Kind tag | KEEP. 8 characters. |
| `tasks.tag.auth` | `Sign in` | Kind tag | Replaces `Auth`. 7 characters. |
| `tasks.tag.finished` | `Finished` | Outcome tag | 8 characters. |
| `tasks.tag.failed` | `Failed` | Outcome tag | 6 characters. |
| `tasks.tag.last` | `Last task` | Idle tag | 9 characters. |
| `tasks.empty` | `No task reported.` | Task value fallback | KEEP. Includes the period. |
| `tasks.time.aria` | `Updated {relative}` | Screen reader label for the task time | Example: `Updated 8s ago`. The visible text stays `8s ago`. |
| `tasks.sr.updated` | `Task updated for {name}: {task}` | Polite announcement, inspector open only | Debounce 500ms. |
| `tasks.sr.finished` | `Task finished for {name}.` | Polite announcement, selected agent only | No task text, to avoid reading a long task twice. |
| `tasks.sr.failed` | `Task failed for {name}.` | Polite announcement, selected agent only | Same. |

### 4.3 Long tasks and detail

- Floor: clamp to 44 characters on desktop, 24 when the canvas is under 520px wide. Add `...`. Two lines maximum. Hard-break a token with no spaces at 24 characters.
- Inspector: show the full task. `.now-task` wraps with `overflow-wrap: anywhere` and the inspector body scrolls. Do not clamp and do not add a `Show full task` button.
- `taskDetail` renders under the task, full width, `white-space: pre-wrap`. No label. It is the permission or question text, so it can be a sentence or a block. If it duplicates `currentTask` exactly, hide it.
- Collapse whitespace runs to one space in the task. Strip control characters. Do not render markdown, backticks, or links.
- Empty or whitespace-only task is the no task state.
- The full task is in the `title` attribute of the task line. The screen reader agent label caps it at 120 characters.

### 4.4 Outcome rules

- `Finished` and `Failed` are task outcomes. The status badge still says `Done` and `Error`.
- The floor bubble for both is transient, 10 seconds, matching the existing done and error badges.
- The inspector keeps the tag until the next status change. It falls back to `Last task` for an idle agent with a task, and hides for an idle agent with none.
- If a finished or failed agent has no task text, hide the floor bubble. The inspector shows the tag with `No task reported.` below it.
- The word `Error` stays reserved for the agent status badge. Do not write `Error task` or `Task error`.

## 5. Inspector context

The section heading becomes `Context`. It shows the team relationship and the session for any agent that has one. Hide the whole section when `teamContext` is null, which means no team, no lead, no parent, and no session.

Section order:

1. Team role
2. Reports to
3. Subagents
4. Session

Examples:

```
Lead
Context
Team role      Lead
Reports to     Top level
Subagents      3 total, 1 needs input
               [opencode-t21] [opencode-t31] [opencode-t41]
Session        ses_9f2a

Subagent
Context
Team role      Subagent · level 2
Reports to     opencode-t11
Subagents      None
Session        ses_9f2a

Terminal with a session
Context
Team role      Terminal
Reports to     Top level
Subagents      None
Session        ses_4b71
```

| Key | String | Where | Notes |
| --- | --- | --- | --- |
| `inspector.wsKind.workspace` | `Workspace` | Inspector eyebrow | KEEP. |
| `inspector.wsKind.team` | `Team room` | Inspector eyebrow | 9 characters. |
| `inspector.context.heading` | `Context` | Section heading | Replaces `Team`. 7 characters. The heading names the section, so no aria-label is needed on it. |
| `inspector.context.role.label` | `Team role` | Row label | KEEP. 9 characters. |
| `inspector.context.role.lead` | `Lead` | Row value | 4 characters. |
| `inspector.context.role.terminal` | `Terminal` | Row value | 8 characters. |
| `inspector.context.role.subagent` | `Subagent · level {level}` | Row value | Visible. The dot is decorative. 17 characters plus the level. |
| `inspector.context.role.subagent.aria` | `Subagent, level {level}` | Accessible value | Example: `Subagent, level 2`. |
| `inspector.context.reports.label` | `Reports to` | Row label | KEEP. 10 characters. |
| `inspector.context.reports.top` | `Top level` | Row value when there is no lead | KEEP. 9 characters. |
| `inspector.context.reports.missing` | `Lead left the floor` | Row value when the lead id is no longer live | 19 characters. |
| `inspector.context.reports.open.aria` | `Open parent agent {lead}` | aria-label on the lead name button | 18 characters plus the lead name. |
| `inspector.context.subagents.label` | `Subagents` | Row label | KEEP. 9 characters. |
| `inspector.context.subagents.none` | `None` | Row value when the agent spawned nothing | 4 characters. |
| `inspector.context.subagents.count` | `{count} total` | Row value for a non-lead with subagents | Example: `2 total`. 6 characters plus the count. |
| `inspector.context.subagents.summary.blocked.one` | `{total} total, 1 needs input` | Summary when one subagent is blocked | 21 characters plus the total. |
| `inspector.context.subagents.summary.blocked.other` | `{total} total, {blocked} need input` | Summary when more than one subagent is blocked | Plural verb. |
| `inspector.context.subagents.summary.working` | `{total} total, {working} working` | Summary when none are blocked and at least one is working | 16 characters plus the counts. |
| `inspector.context.subagents.summary.idle` | `{total} total, {idle} idle` | Summary when all are idle | 13 characters plus the counts. |
| `inspector.context.subagents.title` | `Subagents: {total}. Working {working}, needs input {blocked}, idle {idle}.` | Hover title and SR description | A tally, not a sentence. No verb agreement problems. |
| `inspector.context.subagents.list.aria` | `Subagents of {name}` | aria-label on the subagent button list | 13 characters plus the name. |
| `inspector.context.subagents.item.aria` | `Open {name}, {status}` | aria-label on each subagent button | Example: `Open opencode-t21, Needs input`. |
| `inspector.context.session.label` | `Session` | Row label | KEEP. 7 characters. |
| `inspector.context.session.none` | `Not reported` | Row value when there is no session id | KEEP. 12 characters. |

Rules:

- The visible `Team role` value for a subagent is `Subagent · level 2`. The level is the raw `depth` field plus 1, because the top level agent is level 1. A raw depth of 2 shows `level 3`.
- The dot in `Subagent · level 2` is `aria-hidden`. The accessible name uses a comma: `Subagent, level 2`.
- `Reports to` renders the lead display name as a button. The button underlines the name and opens the lead in the inspector. The aria-label says `Open parent agent {lead}`. When there is no lead, the value is plain text `Top level`.
- `Subagents` for a lead shows the summary and the list of subagent buttons. For a non-lead with children, show `{count} total`. For an agent with none, `None`.
- `Session` shows the OpenCode session id in mono, or `Not reported`. It wraps, so do not truncate it.
- A lead whose subagents are all gone is no longer a lead. Hide the section if that leaves no context to show.

## 6. Rename menu

Flow: `Rename` in the agent head, prefilled and selected field, inline validation, Save closes and toasts, Cancel returns focus, reset is available only when a custom name exists.

```
Rename agent
This changes the name shown here. The original name stays the same.

Display name
[Build lead                          ]
1 to 32 characters.              12 of 32

Current name    opencode-t11
Original name   opencode-t11

[Save]
[Cancel]
[Reset to original]
```

### 6.1 Keys

| Key | String | Where | Notes |
| --- | --- | --- | --- |
| `rename.trigger` | `Rename` | Inspector agent head | KEEP. 6 characters. |
| `rename.trigger.aria` | `Rename {name}` | aria-label on the trigger | KEEP. 7 characters plus the name. |
| `rename.title` | `Rename agent` | Dialog title, h2 | KEEP. 12 characters. |
| `rename.description` | `This changes the name shown here. The original name stays the same.` | Dialog description | 67 characters. One or two lines. |
| `rename.field.label` | `Display name` | Visible field label | KEEP. 12 characters. |
| `rename.field.placeholder` | `{original}` | Placeholder | The original hc name or session label, for example `opencode-t11`. Visible only after the field is cleared. |
| `rename.field.helper` | `1 to 32 characters.` | Helper line | KEEP the current value. 19 characters. |
| `rename.counter` | `{count} of 32` | Character counter | KEEP. Example: `12 of 32`. 8 characters at 2 digits. The current DOM marks it `aria-hidden`. Remove that and include it in the field description. |
| `rename.counter.aria` | `{count} of 32 characters` | Field description | Not a live region. |
| `rename.counter.limit` | `32 of 32, limit reached` | Counter at the limit | 23 characters. |
| `rename.counter.limit.aria` | `32 of 32 characters, limit reached` | Field description at the limit | 34 characters. |
| `rename.current.label` | `Current name` | Definition label | KEEP. Always shown. 12 characters. |
| `rename.original.label` | `Original name` | Definition label | KEEP. Always shown. 13 characters. |
| `rename.action.save` | `Save` | Primary action | KEEP. 4 characters. |
| `rename.action.save.aria` | `Save name for {name}` | aria-label on Save | 14 characters plus the name. |
| `rename.action.save.pending` | `Saving` | Save button while the request runs | KEEP. 6 characters. Add `aria-busy` to the form. |
| `rename.action.cancel` | `Cancel` | Secondary action | KEEP. 6 characters. |
| `rename.action.cancel.aria` | `Cancel rename` | aria-label on Cancel | KEEP. 13 characters. |
| `rename.action.reset` | `Reset to original` | Tertiary action, disabled when there is no custom name | Replaces `Reset alias`. 17 characters. |
| `rename.action.reset.aria` | `Reset name to {original}` | aria-label on Reset | 14 characters plus the original name. |
| `rename.action.reset.disabled` | `No custom name to reset` | Description when Reset is disabled | 23 characters. Attach with `aria-describedby`. |
| `rename.success` | `Renamed to {name}` | Toast, role status | KEEP. Example: `Renamed to Build lead`. No trailing period. |
| `rename.success.reset` | `Name reset to {original}` | Toast, role status | KEEP. Example: `Name reset to opencode-t11`. |
| `rename.pending.sr` | `Saving name.` | Polite status in the dialog | KEEP. 12 characters. |
| `rename.error.vanished.toast` | `Agent left the floor. Name not saved.` | Toast when the agent disappears mid rename | KEEP. 37 characters. |
| `rename.offline.helper` | `You are offline. Reconnect to save this name.` | Inline status while offline | 45 characters. Save is disabled while this shows. |

### 6.2 Validation

Validate on blur and on submit. Clear the error as soon as the input becomes valid. Do not show an error before the first blur or submit. Save stays enabled unless a request is in flight, so the empty and unchanged errors are reachable.

| Key | String | Trigger | Notes |
| --- | --- | --- | --- |
| `rename.error.empty` | `Enter a name.` | Empty or whitespace only | KEEP. 13 characters. |
| `rename.error.long` | `Use 32 characters or fewer.` | More than 32 characters | KEEP. 27 characters. |
| `rename.error.unchanged` | `That is already the current name.` | Trimmed input equals the current display name | KEEP. 33 characters. |
| `rename.error.duplicate` | `Another agent is already named {name}. Pick a different name.` | Duplicate after trim, whitespace collapse, and case folding | 55 characters plus the name. Requires a server check. |
| `rename.error.network` | `The name was not saved. Check the bridge connection, then try again.` | The request rejects while the device is online | 68 characters. |
| `rename.error.offline` | `You are offline. The name was not saved. Reconnect, then try again.` | Submit while offline | 67 characters. |
| `rename.error.invalid` | `That name was not accepted. Use 1 to 32 characters.` | 400 from the server | 51 characters. Replaces the control character wording. |
| `rename.error.format` | `The bridge rejected the request format. Reload the page and try again.` | 415 from the server | 70 characters. |
| `rename.error.unsupported` | `The bridge does not accept renames yet. Update the server and try again.` | 405 from the server | 72 characters. |
| `rename.error.unreadable` | `The bridge sent an unreadable response. Try again.` | Non-JSON or malformed success body | 50 characters. |
| `rename.error.generic` | `The name was not saved. Try again.` | 403, 500, or any other failure | 34 characters. No status code. |

Rules:

- Errors go inline under the field, `role="alert"`, associated with the field by `aria-describedby`. Do not also toast a validation error.
- Lead with what happened, end with what to do. No blame, no "invalid input".
- The name is trimmed and internal whitespace runs collapse to one space before validation and comparison.
- Duplicate comparison ignores case and surrounding spaces. `Build Lead` and `build lead` are the same name. This check does not exist in the server yet; add it or drop the error.
- Length counts code points, not bytes and not UTF-16 units. Do not rely on the browser `maxlength` attribute, because it counts UTF-16 units and silently truncates astral characters. Validate in script and show `rename.error.long`. Keep `maxlength` only as a guard if the team accepts the stricter cap.
- The server allows any printable characters, 1 to 32 code points, and rejects control characters. The client strips the full C0 and C1 ranges (`U+0000` to `U+001F` and `U+007F` to `U+009F`) before submitting. Do not show a charset rule that the server does not enforce.
- A 404 or an agent that disappears is not a field error. Close the dialog and the inspector, then toast `Agent left the floor. Name not saved.` Do not leave an inline error for an agent that is gone.
- A new name equal to the original name is a reset. Use `rename.success.reset`.
- The dialog closes on success and focus returns to the `Rename` trigger. The toast is the only success announcement.

## 7. Empty, loading, error states

Existing full page states stay. The rename dialog and the context section never take over the floor.

| State | Surface | Copy | Action |
| --- | --- | --- | --- |
| Loading the floor | Full page | `Reaching hc...` KEEP | None |
| No agents | Full page | `No agents on the floor` KEEP, with the existing detail and `Copy` | `Copy` |
| Bridge unreachable | Full page | `Can't reach the Herdr bridge` KEEP, with the existing detail | `Retry` |
| Renderer missing | Full page | Existing renderer copy KEEP | `Retry` |
| No team context | Inspector | Section hidden, no empty row | None |
| No lead | Context row | `Top level` | None |
| Lead no longer live | Context row | `Lead left the floor` | None |
| No subagents | Context row | `None` | None |
| No session id | Context row | `Not reported` | None |
| No task | Inspector | `No task reported.` KEEP | None |
| No task on the floor | No bubble | none | None |
| No custom name | Rename dialog | Reset disabled with `No custom name to reset` | None |
| Offline with the menu open | Rename dialog, inline | `You are offline. Reconnect to save this name.` | `Save` disabled, re-enabled on reconnect, typed value kept |
| Agent disappears during rename | Inspector closes, toast | `Agent left the floor. Name not saved.` | None |
| Rename request fails | Rename dialog, inline | The matching `rename.error.*` string | Field focused, value kept |
| No rooms | Covered by the existing empty floor state | KEEP | None |

Loading rules:

- There is no separate loading state for custom names. Aliases arrive with the room state. Do not add a spinner or a skeleton for them.
- A save in flight sets `aria-busy`, disables the field and the actions, and changes the Save label to `Saving`. Re-enable everything if the request fails.
- The rename dialog does not block the floor. The canvas keeps rendering behind it.

Error rules:

- Rename errors never trigger the full page error panel. That panel is only for the bridge and the renderer.
- If the socket drops while the dialog is open, keep the dialog, keep the typed value, disable Save, and show the offline helper. On reconnect, clear the helper and enable Save.
- If the agent vanishes, close the dialog and the inspector, then toast once. Do not leave an inline error pointing at a field for an agent that is gone.
- Repeat the same error string only once. Do not stack a toast and an inline error for the same failure.

## 8. Mobile character limits

These are caps in code points. Truncate at code point or grapheme boundaries. Never split a surrogate pair.

| Element | Max characters | Why |
| --- | --- | --- |
| Room name | 22 | Existing engine truncation plus `...`. Do not raise it. |
| Workspace room count | 22 | `war room · 12 agents` is 20. The plate clamps to 220px at mono 10. |
| Team room count | 14 | `12 subagents` is 12. The plate clamp is shared with the name. |
| Task bubble | 44 desktop, 24 compact | Two lines maximum. Compact applies under 520px canvas width. |
| Inspector eyebrow | 16 | `Team room` is 9, `Workspace` is 9. |
| Team grid label | 14 | Two column grid at 10.5px. `Reports to` is 10. |
| Team grid value | 20 per line | `Subagent · level 4` is 19 and wraps. Session ids wrap and are not capped. |
| Inspector task body | no cap | Wraps, inspector scrolls. |
| Dialog title | 20 | `Rename agent` is 12. |
| Dialog description | 90 | Two lines at 300px wide. |
| Field helper line | 60 | One line preferred. `1 to 32 characters.` is 19. |
| Action button, full width | 18 | `Reset to original` is 17. |
| Toast | 60 | Two lines at 390px, 40 at 320px. Let it wrap, never hard truncate the name. |
| Inline error | 90 | Two lines at 340px. Keep the recovery action last. |
| Screen reader agent label | 160 | Truncate only the task at 120 characters, then add `...`. |

## 9. Screen reader and aria variants

Announcement plan. Use exactly one live region per event.

| Event | Region | String | Notes |
| --- | --- | --- | --- |
| Rename opens | None | none | Focus the prefilled field with the text selected. The dialog name, description, and field label are read. Do not add a live region. |
| Save starts | Dialog status, polite | `Saving name.` | KEEP the current behavior. |
| Save succeeds | Toast, role status, polite | `Renamed to {name}` | Single announcement. The inspector and the agent list update silently. |
| Reset succeeds | Toast, role status, polite | `Name reset to {original}` | |
| Validation error | Inline, role alert | The matching `rename.error.*` string | Focus stays in the field. The alert is in its `aria-describedby`. |
| Agent vanished | Toast, role status | `Agent left the floor. Name not saved.` | Fires after the dialog and inspector close. |
| Task text changes | Polite region, inspector open only | `Task updated for {name}: {task}` | Debounce 500ms. |
| Task finishes | Polite region, selected agent only | `Task finished for {name}.` | No task text. |
| Task fails | Polite region, selected agent only | `Task failed for {name}.` | No task text. |

Do not double announce. The toast is the success announcement. The inline alert is the error announcement.

Accessible names and labels:

| Control or region | Attribute | String |
| --- | --- | --- |
| Rename trigger | `aria-label` | `Rename {name}` |
| Rename dialog | `aria-labelledby` and `aria-describedby` | `Rename agent` and `This changes the name shown here. The original name stays the same.` |
| Display name field | `aria-describedby` | Helper, counter, and error, in that order |
| Save | `aria-label` | `Save name for {name}` |
| Cancel | `aria-label` | `Cancel rename` |
| Reset | `aria-label` | `Reset name to {original}` |
| Reset, disabled | `aria-describedby` | `No custom name to reset` |
| Lead name button | `aria-label` | `Open parent agent {lead}` |
| Subagent button | `aria-label` | `Open {name}, {status}` |
| Subagent list | `aria-label` | `Subagents of {lead}` |
| Team role value, subagent | `aria-label` | `Subagent, level {level}` |
| Task time | sr-only text | `Updated {relative}` |
| Status pills | `aria-label` | `Agent status, subagents included` KEEP |
| Rooms stat | `aria-label` | `Rooms: {rooms}, team rooms: {teams}` or `Rooms: {rooms}` |
| Agents nav | `aria-label` | `Agents` KEEP |

Screen reader agent list. Extend the current label pattern.

| Key | String | When | Notes |
| --- | --- | --- | --- |
| `sr.agent.label.standard` | `{name}, {role}, {status}, in {room}, {taskClause}` | Agent in a workspace room | Extends the current label pattern. |
| `sr.agent.label.team` | `{name}, {role}, {status}, in team room {room}, {taskClause}` | Top level agent in a team room without subagents | |
| `sr.agent.label.subagent` | `{name}, {role}, {status}, in team room {room}, reports to {lead}, {taskClause}` | Any subagent | Parent comes before the task. |
| `sr.agent.label.lead` | `{name}, {role}, {status}, in team room {room}, leads {count} subagents, {taskClause}` | A lead with two or more subagents | Plural. |
| `sr.agent.label.lead.one` | `{name}, {role}, {status}, in team room {room}, leads 1 subagent, {taskClause}` | A lead with exactly one subagent | Singular. |
| `sr.task.clause` | `task {task}` | There is task text | Truncate the task at 120 characters, then add `...`. |
| `sr.task.clause.none` | `no task reported` | No task text | Lowercase, because it continues the list. |

Examples:

```
Workspace: opencode-m5, OpenCode, Working, in katalogin-web, task Ship inventory retry
Team lead: opencode-t11, OpenCode, Needs input, in team room opencode-t11 team, leads 3 subagents, task Choose a migration path
Subagent: opencode-t21, OpenCode, Working, in team room opencode-t11 team, reports to opencode-t11, task Update auth middleware
No task: opencode-t12, Shell, Idle, in katalogin-web, no task reported
```

Rules:

- Use the display name, custom name if set.
- Never announce an abbreviation. `Subagent · level 2` is announced as `Subagent, level 2`. `Needs input` is never shortened.
- The canvas remains one focusable element. The hierarchy for each room must be reachable through the agent list and the inspector. Do not put room counts only in a canvas `title`.
- The middle dot in the inspector meta line and in `Subagent · level 2` is decorative and `aria-hidden`. Aria strings use commas.
- The `Subagents` list is a group of buttons, not a nested list of statuses. Each button opens that subagent in the inspector.
- The task time is announced as `Updated 8s ago`, never as a bare `8s ago`.

## 10. Strings that must not change

Copy these exactly. Do not re-case, re-punctuate, or re-word.

- `Working`, `Needs input`, `Idle`, `Done`, `Error`
- `No task reported.`
- `Now`
- `Team role`, `Reports to`, `Subagents`, `Session`
- `Permission`, `Question`
- `Lead`, `Subagent`, `Terminal`
- `Copy command`, `Copied`
- `Center`, `Fit all`
- `Rooms`
- `Workspace`, `Team room`
- `Connecting`, `Live`, `Reconnecting`, `Offline`
- `No agents on the floor` and its detail
- `Can't reach the Herdr bridge` and its detail
- `Reaching hc...`
- `Retry`
- `Close inspector`
- `Agents`, `Agent status, subagents included`
- `Rename`, `Rename agent`, `Display name`, `Current name`, `Original name`, `Save`, `Cancel`, `Saving`
- `Enter a name.`, `Use 32 characters or fewer.`, `That is already the current name.`
- `Renamed to`, `Name reset to`, `Saving name.`
- Every `hc` command shown in mono

## 11. Copy QA before merge

- Grep the built strings for U+2014 (em dash), U+2013 (en dash), and U+0021 (exclamation mark). All three must return nothing.
- Grep for the banned jargon list in the brief.
- Every button label is a verb plus an object, or has an explicit `aria-label` with the object.
- Every error says what happened and what to do next.
- A 32-character name fits the menu field, the toast, the inspector name, the room plate (truncated), and the screen reader label (truncated at 160).
- A 44-character task fits two bubble lines on desktop. A 24-character task fits compact mode.
- At 320px: no action row overflows and no toast clips its second line.
- The team room plate shows `3 subagents`, not `4 agents`. The lead is named in the room title.
- The HUD `Rooms` number includes team rooms. The team span is a subset, not an addition.
- The HUD pills count the lead and the subagents.
- The `Context` section is hidden for an agent with no team context.
- The rename dialog has a name, a description, a labeled field, a described counter, and a described error.
- The disabled Reset has a reason attached.
- The subagent list is labelled with the lead, and the inspector exposes the level.
- No event is announced twice.

## Appendix: flat key map

```json
{
  "rooms.label.name": "{name}",
  "rooms.label.unnamed": "Untitled workspace",
  "rooms.place.office": "office",
  "rooms.place.lab": "lab",
  "rooms.place.studio": "studio",
  "rooms.place.library": "library",
  "rooms.place.warRoom": "war room",
  "rooms.count.workspace.one": "{place} · 1 agent",
  "rooms.count.workspace.other": "{place} · {count} agents",
  "rooms.count.team.one": "1 subagent",
  "rooms.count.team.other": "{count} subagents",
  "rooms.aria.workspace": "{name}, {place}, {countLabel}",
  "rooms.aria.team": "{name}, team room, 1 lead, {countLabel}",
  "rooms.title.workspace": "{name}, {place}, {countLabel}",
  "rooms.title.team": "{name}, 1 lead, {countLabel}",
  "hud.rooms.label": "Rooms",
  "hud.rooms.teams.one": "1 team",
  "hud.rooms.teams.other": "{count} teams",
  "hud.rooms.title.plain": "Rooms: {rooms}",
  "hud.rooms.title": "Rooms: {rooms}, team rooms: {teams}",
  "hud.pills.aria": "Agent status, subagents included",
  "tasks.heading": "Now",
  "tasks.tag.permission": "Permission",
  "tasks.tag.question": "Question",
  "tasks.tag.auth": "Sign in",
  "tasks.tag.finished": "Finished",
  "tasks.tag.failed": "Failed",
  "tasks.tag.last": "Last task",
  "tasks.empty": "No task reported.",
  "tasks.time.aria": "Updated {relative}",
  "tasks.bubble.working": "{task}",
  "tasks.bubble.blocked.permission": "Permission: {task}",
  "tasks.bubble.blocked.question": "Question: {task}",
  "tasks.bubble.blocked.auth": "Sign in: {task}",
  "tasks.bubble.blocked": "Needs input: {task}",
  "tasks.bubble.finished": "Finished: {task}",
  "tasks.bubble.failed": "Failed: {task}",
  "tasks.bubble.empty": "No task reported",
  "tasks.bubble.truncate": "{text}...",
  "tasks.sr.updated": "Task updated for {name}: {task}",
  "tasks.sr.finished": "Task finished for {name}.",
  "tasks.sr.failed": "Task failed for {name}.",
  "inspector.wsKind.workspace": "Workspace",
  "inspector.wsKind.team": "Team room",
  "inspector.context.heading": "Context",
  "inspector.context.role.label": "Team role",
  "inspector.context.role.lead": "Lead",
  "inspector.context.role.terminal": "Terminal",
  "inspector.context.role.subagent": "Subagent · level {level}",
  "inspector.context.role.subagent.aria": "Subagent, level {level}",
  "inspector.context.reports.label": "Reports to",
  "inspector.context.reports.top": "Top level",
  "inspector.context.reports.missing": "Lead left the floor",
  "inspector.context.reports.open.aria": "Open parent agent {lead}",
  "inspector.context.subagents.label": "Subagents",
  "inspector.context.subagents.none": "None",
  "inspector.context.subagents.count": "{count} total",
  "inspector.context.subagents.summary.blocked.one": "{total} total, 1 needs input",
  "inspector.context.subagents.summary.blocked.other": "{total} total, {blocked} need input",
  "inspector.context.subagents.summary.working": "{total} total, {working} working",
  "inspector.context.subagents.summary.idle": "{total} total, {idle} idle",
  "inspector.context.subagents.title": "Subagents: {total}. Working {working}, needs input {blocked}, idle {idle}.",
  "inspector.context.subagents.list.aria": "Subagents of {name}",
  "inspector.context.subagents.item.aria": "Open {name}, {status}",
  "inspector.context.session.label": "Session",
  "inspector.context.session.none": "Not reported",
  "rename.trigger": "Rename",
  "rename.trigger.aria": "Rename {name}",
  "rename.title": "Rename agent",
  "rename.description": "This changes the name shown here. The original name stays the same.",
  "rename.field.label": "Display name",
  "rename.field.placeholder": "{original}",
  "rename.field.helper": "1 to 32 characters.",
  "rename.counter": "{count} of 32",
  "rename.counter.aria": "{count} of 32 characters",
  "rename.counter.limit": "32 of 32, limit reached",
  "rename.counter.limit.aria": "32 of 32 characters, limit reached",
  "rename.current.label": "Current name",
  "rename.original.label": "Original name",
  "rename.action.save": "Save",
  "rename.action.save.aria": "Save name for {name}",
  "rename.action.save.pending": "Saving",
  "rename.action.cancel": "Cancel",
  "rename.action.cancel.aria": "Cancel rename",
  "rename.action.reset": "Reset to original",
  "rename.action.reset.aria": "Reset name to {original}",
  "rename.action.reset.disabled": "No custom name to reset",
  "rename.success": "Renamed to {name}",
  "rename.success.reset": "Name reset to {original}",
  "rename.pending.sr": "Saving name.",
  "rename.error.vanished.toast": "Agent left the floor. Name not saved.",
  "rename.offline.helper": "You are offline. Reconnect to save this name.",
  "rename.error.empty": "Enter a name.",
  "rename.error.long": "Use 32 characters or fewer.",
  "rename.error.unchanged": "That is already the current name.",
  "rename.error.duplicate": "Another agent is already named {name}. Pick a different name.",
  "rename.error.network": "The name was not saved. Check the bridge connection, then try again.",
  "rename.error.offline": "You are offline. The name was not saved. Reconnect, then try again.",
  "rename.error.invalid": "That name was not accepted. Use 1 to 32 characters.",
  "rename.error.format": "The bridge rejected the request format. Reload the page and try again.",
  "rename.error.unsupported": "The bridge does not accept renames yet. Update the server and try again.",
  "rename.error.unreadable": "The bridge sent an unreadable response. Try again.",
  "rename.error.generic": "The name was not saved. Try again.",
  "sr.agent.label.standard": "{name}, {role}, {status}, in {room}, {taskClause}",
  "sr.agent.label.team": "{name}, {role}, {status}, in team room {room}, {taskClause}",
  "sr.agent.label.subagent": "{name}, {role}, {status}, in team room {room}, reports to {lead}, {taskClause}",
  "sr.agent.label.lead": "{name}, {role}, {status}, in team room {room}, leads {count} subagents, {taskClause}",
  "sr.agent.label.lead.one": "{name}, {role}, {status}, in team room {room}, leads 1 subagent, {taskClause}",
  "sr.task.clause": "task {task}",
  "sr.task.clause.none": "no task reported"
}
```
