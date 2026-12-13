import { accessSync, constants as fsConstants } from "node:fs";
import { execFile } from "node:child_process";
import { spawn, type ChildProcess } from "node:child_process";
import os from "node:os";
import path from "node:path";

import type {
  Agent,
  AgentStatus,
  HcStatus,
  HcTerminal,
  ServerInfo,
  Workspace,
} from "./types.js";

export interface AdapterSnapshot {
  server: ServerInfo;
  workspaces: Workspace[];
}

export interface HerdrAdapterOptions {
  mock?: boolean;
  pollMs?: number;
  onSnapshot: (snapshot: AdapterSnapshot) => void;
  onLog?: (message: string) => void;
}

interface InternalTerminal extends HcTerminal {
  argv?: string[];
  records?: unknown;
  reported?: boolean;
  finished_ms?: number | null;
  exit_code?: number | null;
  signal?: string | null;
}

interface CompactTerminal {
  address: string;
  agent: string | null;
  cwd: string;
  state: string | null;
  status: string | null;
  turn: number | null;
  where: string | null;
}

interface TerminalGroup {
  id: string;
  name: string;
  agents: Agent[];
  paths: Map<string, number>;
}

interface MockWorkspace {
  id: string;
  name: string;
  path: string;
}

interface MockAgent {
  id: string;
  workspaceId: string;
  name: string;
  program: string;
  role: string;
  status: AgentStatus;
  task: string;
  statusMs: number;
  turn: number;
  progress: number | null;
  dueAt: number | null;
}

type SourceState =
  | "starting"
  | "connecting"
  | "connected"
  | "disconnected"
  | "unavailable"
  | "stopped";

const SHELL_NAMES = new Set([
  "bash",
  "sh",
  "zsh",
  "fish",
  "dash",
  "ksh",
  "nu",
  "pwsh",
  "powershell",
  "cmd",
  "cmd.exe",
]);

const RUNTIME_NAMES = new Set(["node", "nodejs", "bun", "deno", "tsx", "npm", "npx"]);

const ROLE_NAMES: Record<string, string> = {
  opencode: "OpenCode",
  claude: "Claude Code",
  "claude-code": "Claude Code",
  codex: "Codex",
  gemini: "Gemini",
  antigravity: "Antigravity",
};

const STATUS_ORDER: Record<AgentStatus, number> = {
  working: 0,
  blocked: 1,
  done: 2,
  error: 3,
  idle: 4,
};

const EVENT_IDLE_TIMEOUT_MS = 25_000;
const FIRST_SNAPSHOT_TIMEOUT_MS = 4_000;
const SERVER_STATUS_INTERVAL_MS = 30_000;
const DISCOVERY_INTERVAL_MS = 10_000;
const MOCK_DONE_HOLD_MS = 10_000;
const DEFAULT_POLL_MS = 1_500;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function nonEmpty(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function slug(value: string): string {
  const result = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return result.length > 0 ? result.slice(0, 48) : "workspace";
}

function titleCase(value: string): string {
  return value
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function baseName(value: string): string {
  const trimmed = value.replace(/[\\/]+$/, "");
  if (!trimmed) return "";
  return path.basename(trimmed);
}

function isShell(name: string | null | undefined): boolean {
  const base = nonEmpty(name);
  if (!base) return false;
  const key = baseName(base).toLowerCase();
  return SHELL_NAMES.has(key) || SHELL_NAMES.has(key.replace(/\.exe$/, ""));
}

function isExecutable(file: string): boolean {
  try {
    accessSync(file, fsConstants.X_OK);
    return true;
  } catch {
    return false;
  }
}

function formatUptime(ms: number): string {
  const totalMinutes = Math.floor(Math.max(0, ms) / 60_000);
  if (totalMinutes < 1) return "just now";
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${String(minutes).padStart(2, "0")}m`;
  return `${minutes}m`;
}

function relativeAge(timestamp: number, now: number): string {
  const seconds = Math.floor(Math.max(0, now - timestamp) / 1000);
  if (seconds < 1) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  const restMinutes = minutes % 60;
  if (hours < 24) {
    return restMinutes > 0 ? `${hours}h ${restMinutes}m ago` : `${hours}h ago`;
  }
  const days = Math.floor(hours / 24);
  const restHours = hours % 24;
  return restHours > 0 ? `${days}d ${restHours}h ago` : `${days}d ago`;
}

function toAgentStatus(state: string | null | undefined): AgentStatus {
  switch (state) {
    case "working":
    case "blocked":
    case "done":
    case "error":
    case "idle":
      return state;
    default:
      return "idle";
  }
}

function toProgress(progress: unknown): number | null {
  if (typeof progress !== "number" || !Number.isFinite(progress)) return null;
  return Math.max(0, Math.min(100, Math.round(progress)));
}

function roleFor(program: string): string {
  const key = baseName(program).toLowerCase().replace(/\.exe$/, "");
  const mapped = ROLE_NAMES[key];
  if (mapped) return mapped;
  if (SHELL_NAMES.has(key)) return "Shell";
  return titleCase(key) || "Task";
}

function programFor(terminal: HcTerminal, internal: InternalTerminal): string {
  const foregroundName = nonEmpty(terminal.foreground?.name);
  if (foregroundName) return foregroundName;
  const argv = terminal.foreground?.argv ?? internal.argv ?? [];
  for (const arg of argv) {
    if (!arg || arg.startsWith("-")) continue;
    const base = baseName(arg);
    if (base) return base;
  }
  return nonEmpty(terminal.agent) ?? "task";
}

function addressParts(address: string): { machine: string | null; suffix: string } {
  const slash = address.indexOf("/");
  if (slash > 0) {
    return {
      machine: address.slice(0, slash),
      suffix: address.slice(slash + 1) || address,
    };
  }
  return { machine: null, suffix: address };
}

function cleanTerminalTitle(title: string | null | undefined): string | null {
  const value = nonEmpty(title);
  if (!value) return null;
  const stripped = value
    .replace(/^(?:OC|CC|[A-Z][A-Z0-9_.-]{1,20}) \| /, "")
    .trim();
  return stripped.length > 0 ? stripped : null;
}

function isOwnVisualizer(terminal: InternalTerminal): boolean {
  const argv = [
    ...(terminal.foreground?.argv ?? []),
    ...(terminal.argv ?? []),
  ];
  const commandLine = argv.join(" ").toLowerCase();
  if (commandLine.includes("herdr-iso-space")) return true;
  const cwd = terminal.foreground?.cwd || terminal.cwd || "";
  if (path.basename(cwd).toLowerCase() !== "herdr-iso-space") return false;
  const program = baseName(argv[0] ?? "").toLowerCase().replace(/\.exe$/, "");
  if (!RUNTIME_NAMES.has(program)) return false;
  return argv.some((arg) => {
    const base = baseName(arg).toLowerCase();
    return base === "index.ts" || base === "index.js" || base === "index.mjs";
  });
}

function hasIdentity(terminal: HcTerminal): boolean {
  if (nonEmpty(terminal.labels?.["herdr.space"])) return true;
  if (nonEmpty(terminal.name)) return true;
  if (terminal.status != null) return true;
  const foregroundName = nonEmpty(terminal.foreground?.name);
  return foregroundName !== null && !isShell(foregroundName);
}

function shouldInclude(terminal: InternalTerminal): boolean {
  if (terminal.state !== "live") return false;
  if (!hasIdentity(terminal)) return false;
  if (isOwnVisualizer(terminal)) return false;
  return true;
}

function workspaceNameFor(
  terminal: HcTerminal,
  terminalPath: string,
  agentName: string,
): string {
  const where = nonEmpty(terminal.labels?.["where"]);
  if (where) {
    const first = where.split(" / ")[0]?.trim();
    if (first) return first;
  }
  const base = nonEmpty(baseName(terminalPath));
  if (base) return base;
  const name = nonEmpty(terminal.name);
  if (name) return name;
  return agentName;
}

function toAgent(terminal: InternalTerminal, now: number): Agent {
  const { machine, suffix } = addressParts(terminal.address);
  const program = programFor(terminal, terminal);
  const role = roleFor(program);
  const rawName = nonEmpty(terminal.name);
  const name = rawName ?? `${slug(program)}-${suffix}`;
  const status = terminal.status ?? null;
  const statusTitle = nonEmpty(status?.title);
  const statusMessage = nonEmpty(status?.msg);
  const title = cleanTerminalTitle(terminal.title);
  const lastActiveMs =
    typeof terminal.status_ms === "number"
      ? terminal.status_ms
      : typeof terminal.created_ms === "number"
        ? terminal.created_ms
        : now;
  const turn =
    typeof terminal.turn === "number" && Number.isFinite(terminal.turn)
      ? Math.max(0, Math.trunc(terminal.turn))
      : 0;
  return {
    id: terminal.address,
    name,
    role,
    status: toAgentStatus(status?.state),
    currentTask: statusTitle ?? statusMessage ?? title ?? "No active task",
    attachCommand: `hc attach ${terminal.address}`,
    lastActive: relativeAge(lastActiveMs, now),
    lastActiveMs,
    turn,
    progress: toProgress(status?.progress),
    machine,
  };
}

function sortAgents(agents: Agent[]): Agent[] {
  return agents.sort((a, b) => {
    const byStatus = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
    if (byStatus !== 0) return byStatus;
    const byName = a.name.localeCompare(b.name, "en");
    if (byName !== 0) return byName;
    return a.id.localeCompare(b.id, "en");
  });
}

function normalize(terminals: Iterable<HcTerminal>, now: number): Workspace[] {
  const groups = new Map<string, TerminalGroup>();
  for (const raw of terminals) {
    const terminal = raw as InternalTerminal;
    if (!shouldInclude(terminal)) continue;
    const agent = toAgent(terminal, now);
    const terminalPath = nonEmpty(terminal.foreground?.cwd) ?? nonEmpty(terminal.cwd) ?? "";
    const space = nonEmpty(terminal.labels?.["herdr.space"]);
    const displayName = workspaceNameFor(terminal, terminalPath, agent.name);
    const id = space ?? `ws-${slug(displayName)}`;

    let group = groups.get(id);
    if (!group) {
      group = { id, name: displayName, agents: [], paths: new Map() };
      groups.set(id, group);
    }
    group.agents.push(agent);
    if (terminalPath) {
      group.paths.set(terminalPath, (group.paths.get(terminalPath) ?? 0) + 1);
    }
  }

  const workspaces: Workspace[] = [];
  for (const group of groups.values()) {
    if (group.agents.length === 0) continue;
    let bestPath = "";
    let bestCount = 0;
    for (const [candidate, count] of group.paths) {
      if (count > bestCount) {
        bestPath = candidate;
        bestCount = count;
      }
    }
    workspaces.push({
      id: group.id,
      name: group.name,
      path: bestPath || "/",
      agents: sortAgents(group.agents),
    });
  }

  return workspaces.sort((a, b) => {
    const byName = a.name.localeCompare(b.name, "en");
    return byName !== 0 ? byName : a.id.localeCompare(b.id, "en");
  });
}

function fingerprintWorkspaces(workspaces: Workspace[]): string {
  return JSON.stringify(
    workspaces.map((workspace) => ({
      id: workspace.id,
      name: workspace.name,
      path: workspace.path,
      agents: workspace.agents.map((agent) => ({
        id: agent.id,
        name: agent.name,
        role: agent.role,
        status: agent.status,
        currentTask: agent.currentTask,
        attachCommand: agent.attachCommand,
        lastActiveMs: agent.lastActiveMs,
        turn: agent.turn,
        progress: agent.progress,
        machine: agent.machine,
      })),
    })),
  );
}

function cloneWorkspaces(workspaces: Workspace[]): Workspace[] {
  return workspaces.map((workspace) => ({
    ...workspace,
    agents: workspace.agents.map((agent) => ({ ...agent })),
  }));
}

function execJson(binary: string, args: string[]): Promise<unknown> {
  return new Promise((resolve, reject) => {
    execFile(
      binary,
      args,
      { timeout: 5_000, maxBuffer: 4 * 1024 * 1024, encoding: "utf8" },
      (error, stdout, stderr) => {
        if (error) {
          const detail = stderr.trim();
          reject(new Error(detail || error.message));
          return;
        }
        const text = stdout.trim();
        if (!text) {
          reject(new Error("empty output"));
          return;
        }
        try {
          resolve(JSON.parse(text) as unknown);
        } catch {
          reject(new Error("invalid JSON output"));
        }
      },
    );
  });
}

function parseTerminal(value: unknown): InternalTerminal | null {
  if (!isRecord(value)) return null;
  const address = typeof value.address === "string" ? value.address : "";
  if (!address) return null;
  return value as unknown as InternalTerminal;
}

function parseCompact(value: unknown): CompactTerminal | null {
  if (!isRecord(value)) return null;
  const address = typeof value.address === "string" ? value.address : "";
  if (!address) return null;
  return {
    address,
    agent: typeof value.agent === "string" ? value.agent : null,
    cwd: typeof value.cwd === "string" ? value.cwd : "",
    state: typeof value.state === "string" ? value.state : null,
    status: typeof value.status === "string" ? value.status : null,
    turn: typeof value.turn === "number" ? value.turn : null,
    where: typeof value.where === "string" ? value.where : null,
  };
}

function readCompactStatus(terminal: CompactTerminal | undefined): string | null {
  return terminal?.status ?? null;
}

function cachedStatusState(terminal: InternalTerminal | undefined): string | null {
  const state = terminal?.status?.state;
  return typeof state === "string" ? state : null;
}

const MOCK_WORKSPACES: MockWorkspace[] = [
  {
    id: "ws-atlas-api",
    name: "atlas-api",
    path: "/home/dev/projects/atlas-api",
  },
  {
    id: "ws-nightshift-ui",
    name: "nightshift-ui",
    path: "/home/dev/projects/nightshift-ui",
  },
  {
    id: "ws-katalogin-backend",
    name: "katalogin-backend",
    path: "/home/dev/projects/katalogin-backend",
  },
  {
    id: "ws-research-notes",
    name: "research-notes",
    path: "/home/dev/projects/research-notes",
  },
];

const MOCK_TASKS: Record<string, string[]> = {
  "ws-atlas-api": [
    "Refactor auth middleware",
    "Add rate limit tests",
    "Trace webhook retries",
    "Update OpenAPI schema",
  ],
  "ws-nightshift-ui": [
    "Draft onboarding motion spec",
    "Polish empty state",
    "Fix focus ring contrast",
    "Tune mobile inspector",
  ],
  "ws-katalogin-backend": [
    "Ship inventory retry",
    "Backfill catalog slugs",
    "Inspect sync queue lag",
    "Harden import parser",
  ],
  "ws-research-notes": [
    "Summarize indexing papers",
    "Draft retrieval eval notes",
    "Compare vector stores",
    "Trim prompt fixtures",
  ],
};

const MOCK_BLOCKED: Record<string, string> = {
  "ws-atlas-api": "Approve session cookie policy",
  "ws-nightshift-ui": "Approve empty state copy",
  "ws-katalogin-backend": "Confirm retry backoff window",
  "ws-research-notes": "Pick the embedding model",
};

function createMockAgents(now: number): MockAgent[] {
  return [
    {
      id: "m1",
      workspaceId: "ws-atlas-api",
      name: "opencode-m1",
      program: "opencode",
      role: "OpenCode",
      status: "working",
      task: "Refactor auth middleware",
      statusMs: now - 42_000,
      turn: 4,
      progress: 42,
      dueAt: null,
    },
    {
      id: "m2",
      workspaceId: "ws-atlas-api",
      name: "codex-m2",
      program: "codex",
      role: "Codex",
      status: "idle",
      task: "No active task",
      statusMs: now - 6 * 60_000,
      turn: 2,
      progress: null,
      dueAt: null,
    },
    {
      id: "m3",
      workspaceId: "ws-nightshift-ui",
      name: "claude-code-m3",
      program: "claude",
      role: "Claude Code",
      status: "blocked",
      task: "Approve empty state copy",
      statusMs: now - 2 * 60_000,
      turn: 7,
      progress: null,
      dueAt: null,
    },
    {
      id: "m4",
      workspaceId: "ws-nightshift-ui",
      name: "gemini-m4",
      program: "gemini",
      role: "Gemini",
      status: "working",
      task: "Draft onboarding motion spec",
      statusMs: now - 18_000,
      turn: 3,
      progress: 61,
      dueAt: null,
    },
    {
      id: "m5",
      workspaceId: "ws-katalogin-backend",
      name: "opencode-m5",
      program: "opencode",
      role: "OpenCode",
      status: "working",
      task: "Ship inventory retry",
      statusMs: now - 8_000,
      turn: 11,
      progress: 78,
      dueAt: null,
    },
    {
      id: "m6",
      workspaceId: "ws-katalogin-backend",
      name: "bash-m6",
      program: "bash",
      role: "Shell",
      status: "idle",
      task: "Watching build logs",
      statusMs: now - 22 * 60_000,
      turn: 0,
      progress: null,
      dueAt: null,
    },
    {
      id: "m7",
      workspaceId: "ws-katalogin-backend",
      name: "antigravity-m7",
      program: "antigravity",
      role: "Antigravity",
      status: "done",
      task: "Migrated catalog import",
      statusMs: now - 3_000,
      turn: 5,
      progress: 100,
      dueAt: now + MOCK_DONE_HOLD_MS,
    },
    {
      id: "m8",
      workspaceId: "ws-research-notes",
      name: "codex-m8",
      program: "codex",
      role: "Codex",
      status: "error",
      task: "Rate limited, retry queued",
      statusMs: now - 4_000,
      turn: 9,
      progress: null,
      dueAt: now + MOCK_DONE_HOLD_MS,
    },
    {
      id: "m9",
      workspaceId: "ws-research-notes",
      name: "opencode-m9",
      program: "opencode",
      role: "OpenCode",
      status: "idle",
      task: "No active task",
      statusMs: now - 11 * 60_000,
      turn: 1,
      progress: null,
      dueAt: null,
    },
  ];
}

export class HerdrAdapter {
  private readonly options: HerdrAdapterOptions;
  private readonly pollMs: number;
  private readonly processStartedAt = Date.now();
  private readonly terminals = new Map<string, InternalTerminal>();
  private readonly mockAgents: MockAgent[];

  private stopped = true;
  private hasSnapshot = false;
  private sourceState: SourceState = "starting";
  private hcBin: string | null = null;
  private eventsChild: ChildProcess | null = null;
  private eventsBuffer = "";
  private eventsStderr = "";
  private lastMessageAt = Date.now();
  private respawnAttempts = 0;
  private pollInFlight = false;
  private serverStatusInFlight = false;
  private pollErrorLogged = false;
  private serverStatusErrorLogged = false;
  private missingLogged = false;
  private readonly getErrors = new Set<string>();
  private coreStartedAt = this.processStartedAt;
  private version = "unknown";
  private core = "unknown";

  private emitTimer: ReturnType<typeof setTimeout> | null = null;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private serverTimer: ReturnType<typeof setInterval> | null = null;
  private watchdogTimer: ReturnType<typeof setInterval> | null = null;
  private respawnTimer: ReturnType<typeof setTimeout> | null = null;
  private discoveryTimer: ReturnType<typeof setTimeout> | null = null;
  private mockTimer: ReturnType<typeof setTimeout> | null = null;
  private firstSnapshotTimer: ReturnType<typeof setTimeout> | null = null;
  private firstSnapshotResolve: (() => void) | null = null;
  private lastFingerprint = "";

  constructor(options: HerdrAdapterOptions) {
    this.options = options;
    this.pollMs = Math.max(250, options.pollMs ?? DEFAULT_POLL_MS);
    const now = Date.now();
    this.mockAgents = options.mock ? createMockAgents(now) : [];
    if (options.mock) {
      this.version = "mock";
      this.core = "local-sim";
    }
  }

  async start(): Promise<void> {
    if (!this.stopped) return;
    this.stopped = false;
    this.sourceState = "starting";

    if (this.options.mock) {
      this.log("mock simulator: 4 workspaces, 9 agents");
      this.emitSnapshot(true);
      this.startMockLoop();
      return;
    }

    const binary = this.findHcBinary();
    if (!binary) {
      this.log(
        "hc binary not found (HC_BIN, PATH, ~/.local/bin, /usr/local/bin, /usr/bin); retrying every 10s with an empty office",
      );
      this.missingLogged = true;
      this.emitSnapshot(true);
      this.scheduleDiscovery();
      return;
    }

    this.hcBin = binary;
    this.beginLiveSources(binary);
    await new Promise<void>((resolve) => {
      this.firstSnapshotResolve = resolve;
      this.firstSnapshotTimer = setTimeout(() => {
        this.firstSnapshotTimer = null;
        if (!this.hasSnapshot) {
          this.emitSnapshot(true);
        }
        const done = this.firstSnapshotResolve;
        this.firstSnapshotResolve = null;
        done?.();
      }, FIRST_SNAPSHOT_TIMEOUT_MS);
    });
  }

  async stop(): Promise<void> {
    if (this.stopped) return;
    this.stopped = true;
    this.sourceState = "stopped";

    for (const timer of [
      this.emitTimer,
      this.respawnTimer,
      this.discoveryTimer,
      this.mockTimer,
      this.firstSnapshotTimer,
    ]) {
      if (timer) clearTimeout(timer);
    }
    for (const timer of [
      this.pollTimer,
      this.serverTimer,
      this.watchdogTimer,
    ]) {
      if (timer) clearInterval(timer);
    }
    this.emitTimer = null;
    this.respawnTimer = null;
    this.discoveryTimer = null;
    this.mockTimer = null;
    this.firstSnapshotTimer = null;
    this.pollTimer = null;
    this.serverTimer = null;
    this.watchdogTimer = null;

    const resolve = this.firstSnapshotResolve;
    this.firstSnapshotResolve = null;
    resolve?.();

    const child = this.eventsChild;
    this.eventsChild = null;
    if (child) {
      await this.terminateChild(child);
    }
  }

  getServerInfo(): ServerInfo {
    const mock = this.options.mock === true;
    return {
      hostname: os.hostname(),
      uptime: formatUptime(Date.now() - this.coreStartedAt),
      mode: mock ? "mock" : "live",
      version: this.version,
      core: this.core,
    };
  }

  private log(message: string): void {
    try {
      this.options.onLog?.(message);
    } catch {
      // A broken logger must not take down the adapter.
    }
  }

  private logSource(state: SourceState, message: string): void {
    if (this.sourceState === state) return;
    this.sourceState = state;
    this.log(message);
  }

  private findHcBinary(): string | null {
    const fromEnv = nonEmpty(process.env.HC_BIN);
    if (fromEnv && isExecutable(fromEnv)) return fromEnv;

    const pathValue = process.env.PATH ?? "";
    for (const directory of pathValue.split(path.delimiter)) {
      if (!directory) continue;
      const candidate = path.join(directory, "hc");
      if (isExecutable(candidate)) return candidate;
    }

    const home = os.homedir();
    for (const candidate of [
      path.join(home, ".local", "bin", "hc"),
      "/usr/local/bin/hc",
      "/usr/bin/hc",
    ]) {
      if (isExecutable(candidate)) return candidate;
    }
    return null;
  }

  private beginLiveSources(binary: string): void {
    this.hcBin = binary;
    if (!this.pollTimer) {
      this.pollTimer = setInterval(() => {
        if (!this.stopped) void this.pollOnce(binary);
      }, this.pollMs);
    }
    if (!this.serverTimer) {
      this.serverTimer = setInterval(() => {
        if (!this.stopped) void this.refreshServerStatus(binary);
      }, SERVER_STATUS_INTERVAL_MS);
    }
    if (!this.watchdogTimer) {
      this.watchdogTimer = setInterval(() => this.checkWatchdog(), 5_000);
    }
    void this.refreshServerStatus(binary);
    if (!this.eventsChild && !this.respawnTimer) {
      this.spawnEvents(binary);
    }
  }

  private scheduleDiscovery(): void {
    if (this.stopped || this.discoveryTimer) return;
    this.discoveryTimer = setTimeout(() => {
      this.discoveryTimer = null;
      if (this.stopped) return;
      const binary = this.findHcBinary();
      if (!binary) {
        this.scheduleDiscovery();
        return;
      }
      this.hcBin = binary;
      if (this.missingLogged) {
        this.missingLogged = false;
        this.logSource("connecting", "hc events: hc binary found, connecting");
      }
      this.beginLiveSources(binary);
    }, DISCOVERY_INTERVAL_MS);
  }

  private spawnEvents(binary: string): void {
    if (this.stopped || this.eventsChild) return;
    this.logSource("connecting", "hc events: connecting");
    this.eventsBuffer = "";
    this.eventsStderr = "";
    this.lastMessageAt = Date.now();

    let child: ChildProcess;
    try {
      child = spawn(binary, ["events", "--json"], {
        stdio: ["ignore", "pipe", "pipe"],
      });
    } catch (error) {
      this.log(`hc events spawn failed: ${errorMessage(error)}`);
      this.scheduleRespawn();
      return;
    }

    this.eventsChild = child;
    child.stdout?.setEncoding("utf8");
    child.stdout?.on("data", (chunk: string) => {
      if (this.eventsChild !== child) return;
      this.handleEventsChunk(chunk);
    });
    child.stderr?.setEncoding("utf8");
    child.stderr?.on("data", (chunk: string) => {
      this.eventsStderr = `${this.eventsStderr}${chunk}`.slice(-600);
    });
    child.on("error", (error) => {
      if (this.eventsChild !== child) return;
      this.log(`hc events error: ${errorMessage(error)}`);
      this.eventsChild = null;
      this.logSource("disconnected", "hc events: disconnected");
      this.scheduleRespawn();
    });
    child.on("exit", (code, signal) => {
      if (this.eventsChild !== child) return;
      this.eventsChild = null;
      if (this.stopped) return;
      const reason = signal ? `signal ${signal}` : `code ${code ?? "unknown"}`;
      const stderr = this.eventsStderr.trim();
      if (stderr) {
        this.log(`hc events stderr: ${stderr.slice(0, 300)}`);
      }
      this.logSource("disconnected", `hc events: exited (${reason}), reconnecting`);
      this.scheduleRespawn();
    });
  }

  private scheduleRespawn(): void {
    if (this.stopped || this.respawnTimer) return;
    const delays = [1_000, 2_000, 4_000, 8_000, 15_000];
    const index = Math.min(this.respawnAttempts, delays.length - 1);
    const delay = delays[index] ?? 15_000;
    this.respawnAttempts += 1;
    this.respawnTimer = setTimeout(() => {
      this.respawnTimer = null;
      if (this.stopped) return;
      const binary = this.hcBin ?? this.findHcBinary();
      if (!binary) {
        this.scheduleDiscovery();
        return;
      }
      this.hcBin = binary;
      this.spawnEvents(binary);
    }, delay);
  }

  private checkWatchdog(): void {
    if (this.stopped) return;
    if (!this.eventsChild) {
      if (!this.respawnTimer && !this.discoveryTimer) {
        const binary = this.hcBin ?? this.findHcBinary();
        if (binary) {
          this.hcBin = binary;
          this.spawnEvents(binary);
        } else {
          this.scheduleDiscovery();
        }
      }
      return;
    }
    if (Date.now() - this.lastMessageAt <= EVENT_IDLE_TIMEOUT_MS) return;
    const child = this.eventsChild;
    this.eventsChild = null;
    this.log("hc events: no output for 25s, restarting");
    this.logSource("disconnected", "hc events: disconnected");
    this.killChild(child);
    this.scheduleRespawn();
  }

  private killChild(child: ChildProcess): void {
    if (child.exitCode !== null) return;
    try {
      child.kill("SIGTERM");
    } catch {
      return;
    }
    const force = setTimeout(() => {
      if (child.exitCode === null) {
        try {
          child.kill("SIGKILL");
        } catch {
          // Already gone.
        }
      }
    }, 1_000);
    force.unref();
  }

  private terminateChild(child: ChildProcess): Promise<void> {
    if (child.exitCode !== null) return Promise.resolve();
    return new Promise<void>((resolve) => {
      let settled = false;
      let force: ReturnType<typeof setTimeout> | null = null;
      let fallback: ReturnType<typeof setTimeout> | null = null;
      const finish = (): void => {
        if (settled) return;
        settled = true;
        if (force) clearTimeout(force);
        if (fallback) clearTimeout(fallback);
        resolve();
      };
      child.once("exit", finish);
      child.once("close", finish);
      try {
        child.kill("SIGTERM");
      } catch {
        finish();
        return;
      }
      force = setTimeout(() => {
        if (child.exitCode === null) {
          try {
            child.kill("SIGKILL");
          } catch {
            // Already gone.
          }
        }
      }, 1_000);
      fallback = setTimeout(finish, 1_500);
      force.unref();
      fallback.unref();
    });
  }

  private handleEventsChunk(chunk: string): void {
    this.eventsBuffer += chunk;
    if (this.eventsBuffer.length > 8 * 1024 * 1024) {
      this.eventsBuffer = "";
      this.log("hc events: dropped oversized partial line");
      return;
    }
    let newline = this.eventsBuffer.indexOf("\n");
    while (newline >= 0) {
      const line = this.eventsBuffer.slice(0, newline);
      this.eventsBuffer = this.eventsBuffer.slice(newline + 1);
      this.handleEventsLine(line);
      newline = this.eventsBuffer.indexOf("\n");
    }
  }

  private handleEventsLine(line: string): void {
    const text = line.replace(/\r$/, "").trim();
    if (!text) return;
    this.lastMessageAt = Date.now();

    let parsed: unknown;
    try {
      parsed = JSON.parse(text) as unknown;
    } catch {
      return;
    }
    if (!isRecord(parsed)) return;

    if (Array.isArray(parsed.terminals) && parsed.method === undefined) {
      this.applyEventsSnapshot(parsed.terminals);
      return;
    }

    const method = typeof parsed.method === "string" ? parsed.method : null;
    if (method === "heartbeat") return;
    if (method !== "event") return;

    const params = parsed.params;
    if (!isRecord(params)) return;
    const terminalId = typeof params.terminal === "string" ? params.terminal : "";
    const type = typeof params.type === "string" ? params.type : "";
    const data = isRecord(params.data) ? params.data : null;
    if (!terminalId || !type || !data) return;
    this.applyDelta(terminalId, type, data);
    this.scheduleEmit();
  }

  private applyEventsSnapshot(values: unknown[]): void {
    this.terminals.clear();
    for (const value of values) {
      const terminal = parseTerminal(value);
      if (terminal) this.terminals.set(terminal.address, terminal);
    }
    this.hasSnapshot = true;
    this.respawnAttempts = 0;
    let live = 0;
    for (const terminal of this.terminals.values()) {
      if (terminal.state === "live") live += 1;
    }
    this.logSource("connected", `hc events: connected (${live} live terminals)`);
    this.emitSnapshot(true);

    if (this.firstSnapshotTimer) {
      clearTimeout(this.firstSnapshotTimer);
      this.firstSnapshotTimer = null;
    }
    if (this.firstSnapshotResolve) {
      const done = this.firstSnapshotResolve;
      this.firstSnapshotResolve = null;
      done();
    }
  }

  private applyDelta(terminalId: string, type: string, data: Record<string, unknown>): void {
    const existing = this.terminals.get(terminalId);

    if (type === "removed") {
      this.terminals.delete(terminalId);
      return;
    }

    if (type === "created") {
      const terminal = parseTerminal(data);
      if (terminal) this.terminals.set(terminal.address || terminalId, terminal);
      return;
    }

    if (!existing) return;

    switch (type) {
      case "status": {
        if ("status" in data) {
          existing.status = isRecord(data.status)
            ? (data.status as unknown as HcStatus)
            : null;
        }
        if ("status_ms" in data) {
          existing.status_ms =
            typeof data.status_ms === "number" ? data.status_ms : null;
        }
        if ("reported" in data) {
          existing.reported = data.reported === true;
        }
        if ("records" in data) {
          existing.records = data.records;
        }
        return;
      }
      case "labels": {
        const labels: Record<string, string> = {};
        const rawLabels = data.labels;
        if (isRecord(rawLabels)) {
          for (const [key, value] of Object.entries(rawLabels)) {
            if (typeof value === "string") labels[key] = value;
          }
        }
        existing.labels = labels;
        return;
      }
      case "finished": {
        existing.state = "finished";
        if ("finished_ms" in data) {
          existing.finished_ms =
            typeof data.finished_ms === "number" ? data.finished_ms : null;
        }
        if ("reason" in data) {
          existing.reason = typeof data.reason === "string" ? data.reason : null;
        }
        if ("exit_code" in data) {
          existing.exit_code =
            typeof data.exit_code === "number" ? data.exit_code : null;
        }
        if ("signal" in data) {
          existing.signal = typeof data.signal === "string" ? data.signal : null;
        }
        existing.foreground = null;
        existing.status = null;
        return;
      }
      default: {
        const patch = data as unknown as Partial<InternalTerminal>;
        this.terminals.set(terminalId, { ...existing, ...patch, address: existing.address });
      }
    }
  }

  private scheduleEmit(): void {
    if (this.stopped || this.emitTimer) return;
    this.emitTimer = setTimeout(() => {
      this.emitTimer = null;
      this.emitSnapshot();
    }, 40);
  }

  private emitSnapshot(force = false): void {
    if (this.stopped) return;
    const now = Date.now();
    const values = this.options.mock ? this.mockTerminals() : this.terminals.values();
    const workspaces = cloneWorkspaces(normalize(values, now));
    const fingerprint = fingerprintWorkspaces(workspaces);
    if (!force && this.options.mock && fingerprint === this.lastFingerprint) return;
    this.lastFingerprint = fingerprint;
    const snapshot: AdapterSnapshot = {
      server: this.getServerInfo(),
      workspaces,
    };
    try {
      this.options.onSnapshot(snapshot);
    } catch (error) {
      this.log(`snapshot callback failed: ${errorMessage(error)}`);
    }
  }

  private async refreshServerStatus(binary: string): Promise<void> {
    if (this.stopped || this.serverStatusInFlight) return;
    this.serverStatusInFlight = true;
    try {
      const raw = await execJson(binary, ["server", "status", "--json"]);
      if (this.stopped || !isRecord(raw)) return;
      const version = typeof raw.version === "string" ? raw.version : this.version;
      const coreRecord = isRecord(raw.core) ? raw.core : null;
      const coreName =
        coreRecord && typeof coreRecord.name === "string" ? coreRecord.name : this.core;
      const uptime =
        typeof raw.uptime_ms === "number" && Number.isFinite(raw.uptime_ms)
          ? Math.max(0, raw.uptime_ms)
          : null;
      const changed = version !== this.version || coreName !== this.core;
      this.version = version;
      this.core = coreName;
      if (uptime !== null) this.coreStartedAt = Date.now() - uptime;
      this.serverStatusErrorLogged = false;
      if (changed && this.hasSnapshot) this.scheduleEmit();
    } catch (error) {
      if (!this.serverStatusErrorLogged) {
        this.serverStatusErrorLogged = true;
        this.log(`hc server status failed: ${errorMessage(error)}`);
      }
    } finally {
      this.serverStatusInFlight = false;
    }
  }

  private async pollOnce(binary: string): Promise<void> {
    if (this.stopped || this.pollInFlight) return;
    this.pollInFlight = true;
    try {
      const raw = await execJson(binary, ["ls", "--json"]);
      if (this.stopped || !isRecord(raw)) return;
      const values = Array.isArray(raw.terminals) ? raw.terminals : [];
      const compactList: CompactTerminal[] = [];
      for (const value of values) {
        const compact = parseCompact(value);
        if (compact) compactList.push(compact);
      }
      const byAddress = new Map<string, CompactTerminal>();
      for (const compact of compactList) byAddress.set(compact.address, compact);

      const changed = new Set<string>();
      for (const compact of compactList) {
        const cached = this.terminals.get(compact.address);
        if (!cached) {
          changed.add(compact.address);
          continue;
        }
        if (compact.agent && cached.agent !== compact.agent) {
          cached.agent = compact.agent;
        }
        const stateChanged =
          compact.state !== null && cached.state !== compact.state;
        const statusChanged = readCompactStatus(compact) !== cachedStatusState(cached);
        const turnChanged =
          compact.turn !== null && (cached.turn ?? 0) !== compact.turn;
        const whereChanged =
          compact.where !== null && cached.labels?.["where"] !== compact.where;
        if (stateChanged || statusChanged || turnChanged || whereChanged) {
          changed.add(compact.address);
        }
      }

      let removed = false;
      for (const address of [...this.terminals.keys()]) {
        if (byAddress.has(address)) continue;
        this.terminals.delete(address);
        removed = true;
      }

      if (changed.size > 0) {
        await Promise.all(
          [...changed].map(async (address) => {
            try {
              const full = await execJson(binary, ["get", address, "--json"]);
              const terminal = parseTerminal(full);
              if (!terminal) return;
              const compact = byAddress.get(address);
              if (compact?.agent) terminal.agent = compact.agent;
              this.terminals.set(address, terminal);
              this.getErrors.delete(address);
            } catch (error) {
              if (!this.getErrors.has(address)) {
                this.getErrors.add(address);
                this.log(`hc get ${address} failed: ${errorMessage(error)}`);
              }
            }
          }),
        );
      }

      this.pollErrorLogged = false;
      if (changed.size > 0 || removed) this.scheduleEmit();
    } catch (error) {
      if (!this.pollErrorLogged) {
        this.pollErrorLogged = true;
        this.log(`hc ls failed: ${errorMessage(error)}`);
      }
    } finally {
      this.pollInFlight = false;
    }
  }

  private startMockLoop(): void {
    const schedule = (): void => {
      if (this.stopped) return;
      const delay = 2_000 + Math.floor(Math.random() * 2_000);
      this.mockTimer = setTimeout(() => {
        this.mockTimer = null;
        if (this.stopped) return;
        this.mockStep();
        schedule();
      }, delay);
    };
    schedule();
  }

  private mockStep(): void {
    const now = Date.now();
    let changed = false;
    const justWentIdle = new Set<MockAgent>();

    for (const agent of this.mockAgents) {
      if (
        agent.dueAt !== null &&
        agent.dueAt <= now &&
        (agent.status === "done" || agent.status === "error")
      ) {
        agent.status = "idle";
        agent.task = "No active task";
        agent.statusMs = now;
        agent.progress = null;
        agent.dueAt = null;
        changed = true;
        justWentIdle.add(agent);
      }
    }

    const selectable = this.mockAgents.filter(
      (agent) =>
        !justWentIdle.has(agent) &&
        (!(agent.status === "done" || agent.status === "error") ||
          (agent.dueAt !== null && agent.dueAt <= now)),
    );
    const picks = Math.min(selectable.length, Math.random() < 0.35 ? 2 : 1);
    const chosen = new Set<MockAgent>();
    for (let i = 0; i < picks; i += 1) {
      const pool = selectable.filter((agent) => !chosen.has(agent));
      if (pool.length === 0) break;
      const agent = pool[Math.floor(Math.random() * pool.length)];
      if (agent) chosen.add(agent);
    }

    for (const agent of chosen) {
      if (agent.status === "done" || agent.status === "error") continue;
      changed = true;
      agent.statusMs = now;
      if (agent.status === "working") {
        const roll = Math.random();
        if (roll < 0.62) {
          agent.status = "done";
          agent.task = `Finished: ${agent.task}`;
          agent.progress = 100;
          agent.turn += 1;
          agent.dueAt = now + MOCK_DONE_HOLD_MS;
        } else if (roll < 0.82) {
          agent.status = "blocked";
          agent.task = MOCK_BLOCKED[agent.workspaceId] ?? "Needs input to continue";
          agent.progress = null;
          agent.turn += 1;
          agent.dueAt = null;
        } else if (roll < 0.92) {
          agent.status = "error";
          agent.task = "Tool call timed out, retry queued";
          agent.progress = null;
          agent.turn += 1;
          agent.dueAt = now + MOCK_DONE_HOLD_MS;
        } else {
          agent.status = "done";
          agent.task = `Finished: ${agent.task}`;
          agent.progress = 100;
          agent.turn += 1;
          agent.dueAt = now + MOCK_DONE_HOLD_MS;
        }
      } else if (agent.status === "blocked") {
        agent.status = "working";
        agent.task = this.mockTask(agent, now);
        agent.progress = 25 + Math.floor(Math.random() * 50);
        agent.dueAt = null;
      } else {
        agent.status = "working";
        agent.task = this.mockTask(agent, now);
        agent.progress = 10 + Math.floor(Math.random() * 55);
        agent.dueAt = null;
      }
    }

    if (changed) this.emitSnapshot();
  }

  private mockTask(agent: MockAgent, now: number): string {
    const tasks = MOCK_TASKS[agent.workspaceId] ?? ["Work in progress"];
    const index = Math.abs(agent.turn + Math.floor(now / 10_000)) % tasks.length;
    return tasks[index] ?? tasks[0] ?? "Work in progress";
  }

  private mockTerminals(): HcTerminal[] {
    const workspaces = new Map(MOCK_WORKSPACES.map((workspace) => [workspace.id, workspace]));
    return this.mockAgents.map((agent) => {
      const workspace = workspaces.get(agent.workspaceId);
      return {
        address: agent.id,
        name: agent.name,
        state: "live",
        cwd: workspace?.path ?? "/",
        title: agent.name,
        agent: agent.program,
        labels: {
          "herdr.space": agent.workspaceId,
          where: `${workspace?.name ?? "workspace"} / 1`,
        },
        foreground: {
          name: agent.program,
          cwd: workspace?.path ?? "/",
          argv: [agent.program],
          pid: 0,
        },
        status: {
          app: agent.program,
          state: agent.status,
          title: agent.task,
          kind: agent.status === "blocked" ? "question" : null,
          progress: agent.progress,
        },
        status_ms: agent.statusMs,
        turn: agent.turn,
        created_ms: this.processStartedAt,
      };
    });
  }
}
