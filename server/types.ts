/**
 * Shared data contract between the Herdr adapter, the WebSocket server and
 * the browser client. Keep this file as the single source of truth: the
 * frontend consumes exactly these shapes (see public/app.js).
 */

/** The five visual states the isometric engine knows how to animate. */
export type AgentStatus = "working" | "blocked" | "idle" | "done" | "error";

/** A normal workspace room or a room owned by a lead terminal and its team. */
export type RoomKind = "workspace" | "team";

/** Interior style the engine draws for a room. Team rooms are war rooms. */
export type RoomArchetype = "office" | "lab" | "studio" | "library" | "war-room";

/** One hc terminal or OpenCode subagent, normalized for the office renderer. */
export interface Agent {
  /** Stable identity: hc address ("t11") or OpenCode session id ("ses_..."). */
  id: string;
  /** Display name: the alias when set, otherwise originalName. */
  name: string;
  /** Role / program label, e.g. "OpenCode", "Claude Code", "Shell", "General". */
  role: string;
  status: AgentStatus;
  /** Latest task title or output snippet. Never empty. */
  currentTask: string;
  /** Ready-to-paste command, e.g. "hc attach t11". */
  attachCommand: string;
  /** Human relative time at snapshot time, e.g. "2s ago". */
  lastActive: string;
  /** Epoch ms of the last status change; clients recompute relative time. */
  lastActiveMs: number;
  /** hc turn counter (increments when the agent stops working). */
  turn: number;
  /** 0..100 when the agent reported progress, otherwise null. */
  progress: number | null;
  /** Remote hc machine name ("machine/address") or null for local. */
  machine: string | null;
  /** status.msg for terminals, null when the status has no detail. */
  taskDetail: string | null;
  /** Blocked reason kind: permission, question or auth. */
  taskKind: string | null;
  /** Parent agent id, null for a root terminal. */
  parentId: string | null;
  /** 0 for a terminal, 1..4 for a subagent. */
  depth: number;
  /** OpenCode session backing this agent, when known. */
  sessionId: string | null;
  /** True for a descendant session, false for an hc terminal. */
  isSubagent: boolean;
  /** True when this terminal owns a team room. */
  isLead: boolean;
  /** Visible descendants for a lead, 0 otherwise. */
  subagentCount: number;
  /** Epoch ms used for ordering inside a team room. */
  updatedMs: number;
  /** User-set display name, or null. */
  alias: string | null;
  /** Name before any alias was applied. */
  originalName: string;
}

/** A Herdr workspace or a team room, rendered as one isometric room pod. */
export interface Workspace {
  /** Stable id: herdr.space label / workspace slug, or "team:<terminal id>". */
  id: string;
  /** Display name, e.g. "katalogin-backend" or "katalogin-backend / t11". */
  name: string;
  /** Best-known working directory for the room label. */
  path: string;
  /** Workspace room or team room. */
  kind: RoomKind;
  /** Interior style, chosen from the room name by the server. */
  archetype: RoomArchetype;
  /** Base workspace id this room belongs to. A base room points at itself. */
  spaceId: string;
  /** Base workspace name, painted on the room wall. */
  spaceName: string;
  /** Lead terminal id for team rooms, null for workspace rooms. */
  parentAgentId: string | null;
  /** Agents in this room, working/blocked first then done/error/idle. */
  agents: Agent[];
}

/** Header metadata shown in the HUD. */
export interface ServerInfo {
  hostname: string;
  /** Compact hc uptime, e.g. "4d 12h" or "3h 08m". */
  uptime: string;
  /** "live" when reading hc, "mock" for the simulator. */
  mode: "live" | "mock";
  /** hc version, e.g. "0.1.23". */
  version: string;
  /** Human core label, e.g. "vps-herdr". */
  core: string;
}

/** Broadcast whenever the normalized snapshot changes. */
export interface StateUpdate {
  type: "STATE_UPDATE";
  /** Epoch milliseconds. */
  timestamp: number;
  server: ServerInfo;
  workspaces: Workspace[];
}

/** Lightweight keep-alive every 10s so clients can detect a dead server. */
export interface Heartbeat {
  type: "HEARTBEAT";
  timestamp: number;
  server: ServerInfo;
}

export type ServerMessage = StateUpdate | Heartbeat;

/** Client -> server messages. Both are optional hints, not required for use. */
export type ClientMessage =
  | { type: "PING" }
  | { type: "REFRESH" };

/* ------------------------------------------------------------------ */
/* Raw hc shapes                                                        */
/* ------------------------------------------------------------------ */

/** One status record reported by a program over OSC 7501. */
export interface HcStatus {
  app?: string;
  state: string; // idle | working | done | blocked | error
  title?: string;
  msg?: string;
  kind?: string | null; // permission | question | auth (blocked only)
  progress?: number | null;
}

/** The subset of `hc get/list/events` output the adapter relies on. */
export interface HcTerminal {
  address: string;
  name?: string | null;
  state: string; // live | finished
  cwd: string;
  title?: string;
  status?: HcStatus | null;
  status_ms?: number | null;
  turn?: number;
  labels?: Record<string, string>;
  foreground?: { name: string; cwd: string; argv: string[]; pid: number } | null;
  agent?: string;
  reason?: string | null;
  created_ms?: number;
  pid?: number | null;
  /** Session records keyed by OpenCode session id (hc `records`). */
  records?: unknown;
}
