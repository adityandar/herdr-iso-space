/**
 * Shared data contract between the Herdr adapter, the WebSocket server and
 * the browser client. Keep this file as the single source of truth: the
 * frontend consumes exactly these shapes (see public/app.js).
 */

/** The five visual states the isometric engine knows how to animate. */
export type AgentStatus = "working" | "blocked" | "idle" | "done" | "error";

/** One hc terminal / pane, normalized for the office renderer. */
export interface Agent {
  /** Stable hc address, e.g. "t11". Used as the engine identity key. */
  id: string;
  /** Short human name, e.g. "opencode · t11". */
  name: string;
  /** Role / program label, e.g. "OpenCode", "Claude Code", "Shell". */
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
}

/** A Herdr workspace / space, rendered as one isometric room pod. */
export interface Workspace {
  /** Stable id: herdr.space label when present, else a slug of the name. */
  id: string;
  /** Display name, e.g. "katalogin-backend". */
  name: string;
  /** Best-known working directory for the room label. */
  path: string;
  /** Agents in this workspace, working/blocked first then done/error/idle. */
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
}
