import assert from "node:assert/strict";
import { mkdtempSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";

import {
  FINISHED_HOLD_MS,
  IDLE_HOLD_MS,
  OpenCodeSessionObserver,
  mapSessionStatus,
  type ObservedSession,
} from "../server/opencode-sessions.js";

interface SqliteStatement {
  run(...params: unknown[]): unknown;
}

interface SqliteDatabase {
  exec(sql: string): void;
  prepare(sql: string): SqliteStatement;
  close(): void;
}

type SqliteCtor = new (file: string) => SqliteDatabase;

const NOW = 1_800_000_000_000;

interface FixtureRow {
  id: string;
  parentId?: string | null;
  title?: string | null;
  agent?: string | null;
  slug?: string | null;
  timeBusy?: number | null;
  timeIdle?: number | null;
  idleOutcome?: string | null;
  timeUpdated?: number | null;
  timeArchived?: number | null;
}

async function loadSqlite(): Promise<SqliteCtor | null> {
  try {
    const loaded: unknown = await import("node:sqlite");
    const candidate = (loaded as { DatabaseSync?: unknown }).DatabaseSync;
    return typeof candidate === "function" ? (candidate as SqliteCtor) : null;
  } catch {
    return null;
  }
}

function createFixture(ctor: SqliteCtor, file: string, rows: FixtureRow[]): void {
  const db = new ctor(file);
  db.exec(
    `CREATE TABLE session_v2 (
      id text PRIMARY KEY,
      parent_id text,
      title text,
      agent text,
      slug text,
      time_busy integer,
      time_idle integer,
      idle_outcome text,
      time_updated integer,
      time_archived integer
    )`,
  );
  const insert = db.prepare(
    `INSERT INTO session_v2
      (id, parent_id, title, agent, slug, time_busy, time_idle, idle_outcome, time_updated, time_archived)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  for (const row of rows) {
    insert.run(
      row.id,
      row.parentId ?? null,
      row.title ?? null,
      row.agent ?? null,
      row.slug ?? null,
      row.timeBusy ?? null,
      row.timeIdle ?? null,
      row.idleOutcome ?? null,
      row.timeUpdated ?? null,
      row.timeArchived ?? null,
    );
  }
  db.close();
}

function idsOf(sessions: ObservedSession[]): string[] {
  return sessions.map((session) => session.id);
}

test("maps session status and applies the visibility windows", async (t) => {
  const ctor = await loadSqlite();
  if (!ctor) {
    t.skip("node:sqlite is not available on this Node build");
    return;
  }
  const dir = mkdtempSync(path.join(tmpdir(), "herdr-sessions-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, "opencode.db");

  createFixture(ctor, file, [
    {
      id: "ses_busy",
      parentId: "ses_root",
      timeBusy: NOW - 5_000,
      timeIdle: NOW - 6_000,
      timeUpdated: NOW - 1_000,
    },
    {
      id: "ses_done",
      parentId: "ses_root",
      timeBusy: NOW - 20_000,
      timeIdle: NOW - 2_000,
      idleOutcome: "succeeded",
      timeUpdated: NOW - 2_000,
    },
    {
      id: "ses_done_old",
      parentId: "ses_root",
      timeIdle: NOW - (FINISHED_HOLD_MS + 5_000),
      idleOutcome: "succeeded",
      timeUpdated: NOW - (FINISHED_HOLD_MS + 5_000),
    },
    {
      id: "ses_error",
      parentId: "ses_root",
      timeIdle: NOW - 1_500,
      idleOutcome: "interrupted",
      timeUpdated: NOW - 1_500,
    },
    {
      id: "ses_idle",
      parentId: "ses_root",
      timeIdle: NOW - (IDLE_HOLD_MS + 1_000),
      timeUpdated: NOW - 5_000,
    },
    {
      id: "ses_idle_old",
      parentId: "ses_root",
      timeUpdated: NOW - (IDLE_HOLD_MS + 1_000),
    },
    {
      id: "ses_archived",
      parentId: "ses_root",
      timeBusy: NOW - 100,
      timeArchived: NOW - 1_000,
    },
  ]);

  const observer = new OpenCodeSessionObserver({ dbPath: file, enabled: true });
  t.after(() => observer.close());
  const teams = await observer.observe(["ses_root"], NOW);
  const team = teams.get("ses_root");
  assert.ok(team, "expected a team for the root session");
  assert.deepEqual(idsOf(team.sessions).sort(), [
    "ses_busy",
    "ses_done",
    "ses_error",
    "ses_idle",
  ]);
  assert.equal(team.visibleCount, 4);
  const status = new Map(team.sessions.map((s) => [s.id, s.status]));
  assert.equal(status.get("ses_busy"), "working");
  assert.equal(status.get("ses_done"), "done");
  assert.equal(status.get("ses_error"), "error");
  assert.equal(status.get("ses_idle"), "idle");

  assert.equal(
    mapSessionStatus(
      {
        id: "x",
        parentId: null,
        title: null,
        agent: null,
        slug: null,
        timeBusy: 10,
        timeIdle: 10,
        idleOutcome: null,
        timeUpdated: 1,
        timeArchived: null,
      },
      NOW,
    ),
    null,
  );
});

test("walks nested descendants up to depth four", async (t) => {
  const ctor = await loadSqlite();
  if (!ctor) {
    t.skip("node:sqlite is not available on this Node build");
    return;
  }
  const dir = mkdtempSync(path.join(tmpdir(), "herdr-sessions-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, "opencode.db");

  const chain: FixtureRow[] = [];
  let parent = "ses_root";
  for (let depth = 1; depth <= 5; depth += 1) {
    const id = `ses_d${depth}`;
    chain.push({
      id,
      parentId: parent,
      timeBusy: NOW - 1_000,
      timeUpdated: NOW - 1_000,
    });
    parent = id;
  }
  createFixture(ctor, file, chain);

  const observer = new OpenCodeSessionObserver({ dbPath: file, enabled: true });
  t.after(() => observer.close());
  const team = (await observer.observe(["ses_root"], NOW)).get("ses_root");
  assert.ok(team);
  assert.deepEqual(idsOf(team.sessions).sort(), [
    "ses_d1",
    "ses_d2",
    "ses_d3",
    "ses_d4",
  ]);
  const depths = new Map(team.sessions.map((s) => [s.id, s.depth]));
  assert.equal(depths.get("ses_d1"), 1);
  assert.equal(depths.get("ses_d4"), 4);
  const nested = team.sessions.find((s) => s.id === "ses_d2");
  assert.equal(nested?.parentId, "ses_d1");
});

test("caps a team at ten while reporting the full count", async (t) => {
  const ctor = await loadSqlite();
  if (!ctor) {
    t.skip("node:sqlite is not available on this Node build");
    return;
  }
  const dir = mkdtempSync(path.join(tmpdir(), "herdr-sessions-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, "opencode.db");

  const rows: FixtureRow[] = [];
  for (let index = 0; index < 12; index += 1) {
    rows.push({
      id: `ses_child_${index.toString().padStart(2, "0")}`,
      parentId: "ses_root",
      timeBusy: NOW - 500,
      timeUpdated: NOW - index * 1_000,
    });
  }
  createFixture(ctor, file, rows);

  const observer = new OpenCodeSessionObserver({ dbPath: file, enabled: true });
  t.after(() => observer.close());
  const team = (await observer.observe(["ses_root"], NOW)).get("ses_root");
  assert.ok(team);
  assert.equal(team.sessions.length, 10);
  assert.equal(team.visibleCount, 12);
  assert.equal(team.sessions[0]?.id, "ses_child_00");
  assert.equal(team.sessions[9]?.id, "ses_child_09");
});

test("tolerates a missing database and a missing table", async (t) => {
  const ctor = await loadSqlite();
  if (!ctor) {
    t.skip("node:sqlite is not available on this Node build");
    return;
  }
  const dir = mkdtempSync(path.join(tmpdir(), "herdr-sessions-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));

  const missing = new OpenCodeSessionObserver({
    dbPath: path.join(dir, "nope.db"),
    enabled: true,
  });
  t.after(() => missing.close());
  assert.equal((await missing.observe(["ses_root"], NOW)).size, 0);

  const wrongSchema = path.join(dir, "other.db");
  const db = new ctor(wrongSchema);
  db.exec("CREATE TABLE unrelated (id text)");
  db.close();
  const drifted = new OpenCodeSessionObserver({ dbPath: wrongSchema, enabled: true });
  t.after(() => drifted.close());
  assert.equal((await drifted.observe(["ses_root"], NOW)).size, 0);

  // Schema drift: extra and missing columns must not break the walk.
  const driftFile = path.join(dir, "drift.db");
  const driftDb = new ctor(driftFile);
  driftDb.exec(
    "CREATE TABLE session_v2 (id text, parent_id text, time_busy integer, time_updated integer, extra text)",
  );
  driftDb
    .prepare(
      "INSERT INTO session_v2 (id, parent_id, time_busy, time_updated, extra) VALUES (?, ?, ?, ?, ?)",
    )
    .run("ses_drift", "ses_root", NOW - 1_000, NOW - 1_000, "ignored");
  driftDb.close();
  const driftObserver = new OpenCodeSessionObserver({
    dbPath: driftFile,
    enabled: true,
  });
  t.after(() => driftObserver.close());
  const driftTeam = (await driftObserver.observe(["ses_root"], NOW)).get("ses_root");
  assert.deepEqual(idsOf(driftTeam?.sessions ?? []), ["ses_drift"]);
  assert.equal(driftTeam?.sessions[0]?.title, null);
});

test("reopens a replaced database file", async (t) => {
  const ctor = await loadSqlite();
  if (!ctor) {
    t.skip("node:sqlite is not available on this Node build");
    return;
  }
  const dir = mkdtempSync(path.join(tmpdir(), "herdr-sessions-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, "opencode.db");

  createFixture(ctor, file, [
    {
      id: "ses_old_child",
      parentId: "ses_root",
      timeBusy: NOW - 1_000,
      timeUpdated: NOW - 1_000,
    },
  ]);
  const observer = new OpenCodeSessionObserver({ dbPath: file, enabled: true });
  t.after(() => observer.close());
  const first = (await observer.observe(["ses_root"], NOW)).get("ses_root");
  assert.deepEqual(idsOf(first?.sessions ?? []), ["ses_old_child"]);

  const replacement = path.join(dir, "replacement.db");
  createFixture(ctor, replacement, [
    {
      id: "ses_new_child",
      parentId: "ses_root",
      timeBusy: NOW - 1_000,
      timeUpdated: NOW - 1_000,
    },
  ]);
  renameSync(replacement, file);
  const second = (await observer.observe(["ses_root"], NOW)).get("ses_root");
  assert.deepEqual(idsOf(second?.sessions ?? []), ["ses_new_child"]);
});

test("stays off when disabled", async (t) => {
  const ctor = await loadSqlite();
  if (!ctor) {
    t.skip("node:sqlite is not available on this Node build");
    return;
  }
  const dir = mkdtempSync(path.join(tmpdir(), "herdr-sessions-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, "opencode.db");
  createFixture(ctor, file, [
    {
      id: "ses_child",
      parentId: "ses_root",
      timeBusy: NOW - 1_000,
      timeUpdated: NOW - 1_000,
    },
  ]);
  const observer = new OpenCodeSessionObserver({ dbPath: file, enabled: false });
  t.after(() => observer.close());
  assert.equal((await observer.observe(["ses_root"], NOW)).size, 0);
});
