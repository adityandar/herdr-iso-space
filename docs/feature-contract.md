# Feature contract: task visibility, agent teams, aliases, scene identity

Status: frozen for implementation. Change this file before changing the shape.

## Goals

1. The floor shows what an agent is doing, not only that it is working.
2. An agent that spawns subagents moves to a team room. Its subagents arrive
   there, and the room dissolves when they finish.
3. Every agent can be renamed from the inspector. The alias survives restarts.
4. Each room reads as a specific place: office, lab, studio, library, or war
   room, with a pantry corner, not as an identical empty platform.

## Data source for subagents

`hc` exposes parent terminals, but OpenCode subagents run inside one terminal.
The OpenCode background service stores them in
`~/.local/share/opencode/opencode.db`, table `session_v2`:

- `id`: session id, e.g. `ses_d8f50e493ffe...`
- `parent_id`: parent session id or null
- `title`: the task the session is doing
- `agent`: `build`, `general`, `explore`, and so on
- `slug`: stable human-friendly name, e.g. `clever-knight`
- `time_busy`, `time_idle`, `idle_outcome`, `time_updated`, `time_archived`

Link a terminal to its root session through `hc` `records` keys. Those keys are
the same session ids. Walk descendants recursively, up to depth 4.

Status mapping:

| Session state | Office status |
| --- | --- |
| `time_busy > coalesce(time_idle, 0)` | working |
| idle, `idle_outcome = succeeded` | done |
| idle, `idle_outcome = interrupted` | error |
| idle, no outcome | idle |

Visibility: busy sessions always; finished sessions for 10 seconds after
`time_idle`; other idle sessions for 30 seconds after `time_updated`; archived
sessions never. Cap at 10 descendants per team, newest and busiest first, and
report the full count.

The observer is optional. If the database or table is missing, the dashboard
runs exactly as today with terminals only. Path override: `OPENCODE_DB`.
Disable: `OPENCODE_SESSIONS=off`.

## Contract additions

```ts
type RoomKind = "workspace" | "team";
type RoomArchetype = "office" | "lab" | "studio" | "library" | "war-room";

interface Workspace {
  id: string;
  name: string;
  path: string;
  kind: RoomKind;                 // new
  archetype: RoomArchetype;       // new, server chooses from the name
  spaceId: string;                // new, base workspace id (self for a base room)
  spaceName: string;              // new, base workspace name painted on the wall
  parentAgentId: string | null;   // new, lead terminal id for team rooms
  agents: Agent[];
}

interface Agent {
  // existing fields stay
  taskDetail: string | null;      // new, status.msg or null
  taskKind: string | null;        // new, permission | question | auth
  parentId: string | null;        // new, null for a root terminal
  depth: number;                  // new, 0 for a root terminal
  sessionId: string | null;       // new, OpenCode session backing this agent
  isSubagent: boolean;            // new
  isLead: boolean;                // new, a terminal that owns a team room
  subagentCount: number;          // new, visible descendants
  updatedMs: number;              // new, epoch ms used for team ordering
  alias: string | null;           // new, user-set display name
  originalName: string;           // new, name before the alias
}
```

Rules:

- Terminal agent ids stay the hc address (`t11`). Subagent ids are the session
  id (`ses_...`). Alias keys use those ids.
- A team room id is `team:<terminal id>`. It contains the lead and its
  descendants. The lead is removed from the workspace room. A workspace room
  with no remaining agents is omitted.
- Team room name: `<workspace name> / <lead display name>`, truncated by the engine.
  `path` is the workspace path. `parentAgentId` is the lead id.
- A team room archetype is always `war-room`.
- Workspace archetype by name, case-insensitive: `api`, `backend`, `server`,
  `infra`, `worker`, `service` -> lab; `ui`, `web`, `front`, `design`,
  `studio`, `app` -> studio; `notes`, `docs`, `research`, `writing`, `wiki` ->
  library; otherwise office.
- Subagent default name: title-cased `slug` (e.g. `Clever Knight`), fallback
  title-cased `agent`, fallback `Subagent <last 4 of id>`.
- Subagent role: title-cased `agent` (`General`, `Explore`, `Build`).
- `attachCommand` for a subagent is the lead terminal's `hc attach` command.
- `currentTask`: status title, else status message, else terminal title, else
  "No active task". For subagents: session title.
- `lastActiveMs` / `updatedMs`: status time for terminals, `time_updated` for
  sessions.

## Rename API

`POST /api/rename`

```json
{ "agentId": "t11", "name": "Backend lead" }
```

- `Content-Type: application/json`, body under 4KB.
- `name`: trimmed, 1 to 32 characters, no control characters. Sending an empty
  string clears the alias.
- Unknown or currently invisible agent: 404. Invalid body: 400. Wrong content
  type: 415. Other methods: 405 with `Allow`.
- Same-origin only: if `Origin` is present its host must equal `Host`. Reject
  cross-site `Sec-Fetch-Site`.
- Response: `{ "ok": true, "agentId": "...", "alias": "Backend lead" | null }`.
- Persist aliases at `~/.local/state/herdr-iso-space/aliases.json`, atomically.
  Override with `ALIASES_FILE`. Never write inside the repository.
- After a successful rename the adapter emits a fresh snapshot. The client does
  not need a second refresh request.
- Aliases apply to team room names too (`<lead alias> team`).
- Clearing an alias restores `originalName`.

## Engine contract additions

`setState(workspaces)` keeps its signature. The engine reads the new fields.

- At overview (`z < 0.85`) draw one room card per room with name, counts, and
  the top active task. Draw no agent tags except the selected or hovered one.
- At floor (`0.85 <= z < 1.25`) and close (`z >= 1.25`) draw one flat task tag
  per agent: status rail, display name, task. No tail, uppercase header, or
  separate nameplate. Collision-managed; never cover the room card.
- Team rooms use a war-room layout: one table, the lead at the head, subagents
  around it, a whiteboard with sticky notes, a coffee pot, and a pantry nook.
- Workspace rooms use their archetype layout and keep a pantry corner where
  idle agents gather.
- Room signs sit on the room's front edge. Team rooms show the lead name, the
  subagent count, and a `team` marker. The base space name is painted on the
  room wall (`spaceName`), including on a team wing.
- No new global. No DOM access outside the canvas. No frontend dependency.

## Mock requirements

The simulator must exercise: a team room with a busy subagent, a finished
subagent that leaves after the hold, nested depth, and at least three room
archetypes. Keep four base workspaces and add subagents in `atlas-ops` and
`research-notes`.

## Budget

The dashboard total may grow to at most 125,000 bytes raw and 40,000 bytes gzip. Update
`scripts/check-assets.mjs`, README, AGENTS.md, and DESIGN.md in the same
change. The features page stays JavaScript-free.
