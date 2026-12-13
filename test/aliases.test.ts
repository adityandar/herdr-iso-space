import assert from "node:assert/strict";
import { mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";

import {
  MAX_ALIASES,
  AliasStore,
  validateAlias,
} from "../server/aliases.js";

test("validates rename payloads", () => {
  assert.deepEqual(validateAlias("  Backend lead  "), {
    ok: true,
    alias: "Backend lead",
  });
  assert.deepEqual(validateAlias("   "), { ok: true, alias: null });
  assert.equal(validateAlias("x".repeat(33)).ok, false);
  assert.equal(validateAlias(42).ok, false);
  assert.equal(validateAlias("line\nbreak").ok, false);
});

test("persists aliases atomically with private modes", (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "herdr-aliases-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, "state", "aliases.json");

  const store = new AliasStore({ file });
  assert.equal(store.set("t11", "Backend lead"), "Backend lead");
  assert.equal(store.set("ses_abc", "Calm Island"), "Calm Island");
  assert.equal(statSync(file).mode & 0o777, 0o600);
  assert.equal(statSync(path.dirname(file)).mode & 0o777, 0o700);

  const reloaded = new AliasStore({ file });
  assert.equal(reloaded.get("t11"), "Backend lead");
  assert.equal(reloaded.get("ses_abc"), "Calm Island");

  assert.equal(reloaded.set("t11", null), null);
  assert.equal(reloaded.get("t11"), null);
  assert.equal(new AliasStore({ file }).get("t11"), null);
});

test("caps the persisted map at 500 entries", (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "herdr-aliases-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, "aliases.json");
  const store = new AliasStore({ file });
  for (let index = 0; index < MAX_ALIASES + 5; index += 1) {
    store.set(`t${index}`, `Agent ${index}`);
  }
  const reloaded = new AliasStore({ file });
  assert.equal(reloaded.entries().length, MAX_ALIASES);
  assert.equal(reloaded.get("t0"), null);
  assert.equal(reloaded.get("t4"), null);
  assert.equal(reloaded.get("t5"), "Agent 5");
  assert.equal(
    reloaded.get(`t${MAX_ALIASES + 4}`),
    `Agent ${MAX_ALIASES + 4}`,
  );
});
