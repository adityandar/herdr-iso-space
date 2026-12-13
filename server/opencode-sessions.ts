/**
 * Optional read-only observer for OpenCode subagent sessions.
 *
 * The OpenCode background service keeps its sessions in a SQLite database
 * (session_v2 table). hc terminal records carry the root session id, so the
 * adapter can walk descendants and show them as a team inside a war room.
 *
 * The observer is best effort by design. A missing database, a missing table,
 * schema drift, a replaced file, or a Node build without node:sqlite must
 * leave the dashboard exactly as it is today: terminals only.
 */

import { statSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import type { AgentStatus } from "./types.js";

export const MAX_SESSIONS_PER_TEAM = 10;
export const MAX_SESSION_DEPTH = 4;
export const FINISHED_HOLD_MS = 10_000;
export const IDLE_HOLD_MS = 30_000;

const MAX_ROWS_PER_LEVEL = 400;
const MAX_TRACKED_ROWS = 500;
const MAX_ROOTS_PER_PASS = 64;
const CHUNK_SIZE = 16;
const PASS_BUDGET_MS = 8;
const DEFAULT_DB = path.join(
  os.homedir(),
  ".local",
  "share",
  "opencode",
  "opencode.db",
);

/** One descendant session, already mapped to an office status. */
export interface ObservedSession {
  id: string;
  parentId: string | null;
  depth: number;
  title: string | null;
  agent: string | null;
  slug: string | null;
  status: AgentStatus;
  updatedMs: number;
}

/** The visible descendants of one root session. */
export interface SessionTeam {
  rootSessionId: string;
  /** Capped at MAX_SESSIONS_PER_TEAM, busiest and newest first. */
  sessions: ObservedSession[];
  /** Every visible descendant, including the ones beyond the cap. */
  visibleCount: number;
}

export interface OpenCodeSessionObserverOptions {
  /** Absolute database path. Defaults to OPENCODE_DB, then the state dir. */
  dbPath?: string;
  /** Defaults to false when OPENCODE_SESSIONS=off. */
  enabled?: boolean;
  onLog?: (message: string) => void;
  maxDepth?: number;
  maxSessions?: number;
}

interface SqliteStatement {
  all(...params: unknown[]): unknown[];
}

interface SqliteDatabase {
  prepare(sql: string): SqliteStatement;
  close(): void;
}

type SqliteCtor = new (
  file: string,
  options?: { readOnly?: boolean },
) => SqliteDatabase;

interface ParsedRow {
  id: string;
  parentId: string | null;
  title: string | null;
  agent: string | null;
  slug: string | null;
  timeBusy: number | null;
  timeIdle: number | null;
  idleOutcome: string | null;
  timeUpdated: number | null;
  timeArchived: number | null;
}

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

/** Session times are epoch ms in current builds, seconds in older ones. */
function readTime(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return null;
  return value < 1e12 ? Math.round(value * 1000) : Math.round(value);
}

function parseRow(value: unknown): ParsedRow | null {
  if (!isRecord(value)) return null;
  const id = nonEmpty(typeof value["id"] === "string" ? value["id"] : null);
  if (!id) return null;
  return {
    id,
    parentId: nonEmpty(typeof value["parent_id"] === "string" ? value["parent_id"] : null),
    title: nonEmpty(typeof value["title"] === "string" ? value["title"] : null),
    agent: nonEmpty(typeof value["agent"] === "string" ? value["agent"] : null),
    slug: nonEmpty(typeof value["slug"] === "string" ? value["slug"] : null),
    timeBusy: readTime(value["time_busy"]),
    timeIdle: readTime(value["time_idle"]),
    idleOutcome:
      typeof value["idle_outcome"] === "string" ? value["idle_outcome"] : null,
    timeUpdated: readTime(value["time_updated"]),
    timeArchived: readTime(value["time_archived"]),
  };
}

/** Contract status mapping, or null when the session is not visible. */
export function mapSessionStatus(row: ParsedRow, now: number): AgentStatus | null {
  if (row.timeArchived !== null) return null;
  if (row.timeBusy !== null && row.timeBusy > (row.timeIdle ?? 0)) return "working";

  const reference = row.timeIdle ?? row.timeUpdated;
  if (reference === null) return null;
  const age = now - reference;

  if (row.idleOutcome === "succeeded") {
    return age <= FINISHED_HOLD_MS ? "done" : null;
  }
  if (row.idleOutcome === "interrupted") {
    return age <= FINISHED_HOLD_MS ? "error" : null;
  }
  return row.timeUpdated !== null && now - row.timeUpdated <= IDLE_HOLD_MS
    ? "idle"
    : null;
}

const STATUS_RANK: Record<AgentStatus, number> = {
  working: 0,
  blocked: 1,
  done: 1,
  error: 1,
  idle: 2,
};

/** Busy first, then newest, then stable by id. */
export function compareSessions(a: ObservedSession, b: ObservedSession): number {
  const byRank = STATUS_RANK[a.status] - STATUS_RANK[b.status];
  if (byRank !== 0) return byRank;
  const byTime = b.updatedMs - a.updatedMs;
  if (byTime !== 0) return byTime;
  return a.id.localeCompare(b.id, "en");
}

export class OpenCodeSessionObserver {
  readonly dbPath: string;
  private readonly enabled: boolean;
  private readonly maxDepth: number;
  private readonly maxSessions: number;
  private readonly log: (message: string) => void;

  private ctor: SqliteCtor | null = null;
  private moduleUnavailable = false;
  private db: SqliteDatabase | null = null;
  private identity: string | null = null;
  private readonly statements = new Map<number, SqliteStatement>();
  private readonly logged = new Set<string>();
  private sourceState = "idle";
  private closed = false;

  constructor(options: OpenCodeSessionObserverOptions = {}) {
    const envOff = (process.env.OPENCODE_SESSIONS ?? "").trim().toLowerCase();
    this.enabled = options.enabled ?? envOff !== "off";
    const fromEnv = (process.env.OPENCODE_DB ?? "").trim();
    const wanted = options.dbPath?.trim() || fromEnv || DEFAULT_DB;
    this.dbPath = path.resolve(wanted);
    this.maxDepth = Math.max(1, Math.min(MAX_SESSION_DEPTH, options.maxDepth ?? MAX_SESSION_DEPTH));
    this.maxSessions = Math.max(
      1,
      Math.min(MAX_SESSIONS_PER_TEAM, options.maxSessions ?? MAX_SESSIONS_PER_TEAM),
    );
    this.log = options.onLog ?? (() => {});
  }

  get isEnabled(): boolean {
    return this.enabled && !this.closed;
  }

  close(): void {
    this.closed = true;
    this.closeDb();
  }

  /**
   * Read every visible descendant of the given root session ids. Never throws.
   * One database pass stays under a few milliseconds by budget and row caps.
   */
  async observe(
    rootIds: Iterable<string>,
    now: number = Date.now(),
  ): Promise<Map<string, SessionTeam>> {
    const teams = new Map<string, SessionTeam>();
    if (!this.isEnabled) return teams;

    const roots: string[] = [];
    const seenRoots = new Set<string>();
    for (const value of rootIds) {
      if (typeof value !== "string") continue;
      const root = value.trim();
      if (!root || seenRoots.has(root)) continue;
      seenRoots.add(root);
      roots.push(root);
      if (roots.length >= MAX_ROOTS_PER_PASS) break;
    }
    if (roots.length === 0) return teams;

    if (!this.databaseExists()) {
      this.closeDb();
      this.setState(
        "missing",
        `opencode sessions: database not found at ${this.dbPath}, waiting`,
      );
      return teams;
    }

    const ctor = await this.loadCtor();
    if (!ctor) return teams;

    const db = this.open(ctor);
    if (!db) return teams;

    const deadline = Date.now() + PASS_BUDGET_MS;
    let budgetHit = false;
    for (const root of roots) {
      if (this.closed) break;
      try {
        const found = this.walk(db, root, now, deadline);
        budgetHit = budgetHit || found.budgetHit;
        if (found.sessions.length === 0) continue;
        teams.set(root, {
          rootSessionId: root,
          sessions: found.sessions.slice(0, this.maxSessions),
          visibleCount: Math.max(found.sessions.length, found.visibleCount),
        });
      } catch (error) {
        this.closeDb();
        this.setState(
          "error",
          `opencode sessions: read failed (${errorMessage(error)}), retrying`,
        );
        return teams;
      }
    }

    this.setState("active", `opencode sessions: observing ${this.dbPath}`);
    if (budgetHit) {
      this.logOnce(
        "opencode sessions: one pass hit the time or row cap, snapshot is partial",
      );
    }
    return teams;
  }

  private walk(
    db: SqliteDatabase,
    root: string,
    now: number,
    deadline: number,
  ): { sessions: ObservedSession[]; budgetHit: boolean; visibleCount: number } {
    const visible: ObservedSession[] = [];
    const seen = new Set<string>([root]);
    let frontier: string[] = [root];
    let budgetHit = false;
    let visibleCount = 0;

    for (let depth = 1; depth <= this.maxDepth; depth += 1) {
      if (frontier.length === 0) break;
      if (Date.now() > deadline) {
        budgetHit = true;
        break;
      }

      const rows = this.children(db, frontier);

      const next: string[] = [];
      for (const raw of rows) {
        const row = parseRow(raw);
        if (!row || seen.has(row.id)) continue;
        seen.add(row.id);
        if (seen.size > MAX_TRACKED_ROWS) {
          budgetHit = true;
          break;
        }
        next.push(row.id);
        const status = mapSessionStatus(row, now);
        if (status === null) continue;
        visibleCount += 1;
        visible.push({
          id: row.id,
          parentId: row.parentId,
          depth,
          title: row.title,
          agent: row.agent,
          slug: row.slug,
          status,
          updatedMs: row.timeUpdated ?? row.timeIdle ?? row.timeBusy ?? now,
        });
      }
      frontier = next;
      if (budgetHit) break;
    }

    visible.sort(compareSessions);
    return { sessions: visible, budgetHit, visibleCount };
  }

  private children(db: SqliteDatabase, parents: string[]): unknown[] {
    const rows: unknown[] = [];
    for (let index = 0; index < parents.length; index += CHUNK_SIZE) {
      const chunk = parents.slice(index, index + CHUNK_SIZE);
      if (chunk.length === 0) continue;
      const statement = this.statement(db, chunk.length);
      rows.push(...statement.all(...chunk));
      if (rows.length >= MAX_ROWS_PER_LEVEL) break;
    }
    return rows;
  }

  private statement(db: SqliteDatabase, count: number): SqliteStatement {
    const cached = this.statements.get(count);
    if (cached) return cached;
    const placeholders = Array.from({ length: count }, () => "?").join(", ");
    const statement = db.prepare(
      `SELECT * FROM session_v2 WHERE parent_id IN (${placeholders}) LIMIT ${MAX_ROWS_PER_LEVEL}`,
    );
    this.statements.set(count, statement);
    return statement;
  }

  private databaseExists(): boolean {
    try {
      return statSync(this.dbPath).isFile();
    } catch {
      return false;
    }
  }

  private open(ctor: SqliteCtor): SqliteDatabase | null {
    let identity: string;
    try {
      const info = statSync(this.dbPath);
      if (!info.isFile()) return null;
      identity = `${String(info.dev)}:${String(info.ino)}`;
    } catch {
      return null;
    }

    if (this.db && this.identity === identity) return this.db;
    this.closeDb();
    try {
      const db = new ctor(this.dbPath, { readOnly: true });
      this.db = db;
      this.identity = identity;
      return db;
    } catch (error) {
      this.closeDb();
      this.setState(
        "error",
        `opencode sessions: cannot open ${this.dbPath} (${errorMessage(error)}), retrying`,
      );
      return null;
    }
  }

  private closeDb(): void {
    this.statements.clear();
    this.identity = null;
    const db = this.db;
    this.db = null;
    if (!db) return;
    try {
      db.close();
    } catch {
      // A database replaced under us may fail to close; nothing to recover.
    }
  }

  private async loadCtor(): Promise<SqliteCtor | null> {
    if (this.ctor) return this.ctor;
    if (this.moduleUnavailable) return null;
    try {
      // Non-literal specifier so a Node 20 type check never resolves the module.
      const specifier = "node:sqlite";
      const loaded: unknown = await import(specifier);
      const candidate = isRecord(loaded) ? loaded["DatabaseSync"] : undefined;
      if (typeof candidate !== "function") {
        throw new Error("DatabaseSync export not found");
      }
      this.ctor = candidate as SqliteCtor;
      return this.ctor;
    } catch (error) {
      this.moduleUnavailable = true;
      this.setState(
        "unsupported",
        `opencode sessions: node:sqlite unavailable (${errorMessage(error)}), observer disabled`,
      );
      return null;
    }
  }

  private setState(state: string, message: string): void {
    if (this.sourceState === state) return;
    this.sourceState = state;
    this.logOnce(message);
  }

  private logOnce(message: string): void {
    if (this.logged.has(message)) return;
    if (this.logged.size > 32) this.logged.clear();
    this.logged.add(message);
    try {
      this.log(message);
    } catch {
      // A broken logger must not affect the adapter.
    }
  }
}
