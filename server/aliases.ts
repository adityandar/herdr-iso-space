/**
 * In-memory alias map with atomic persistence.
 *
 * Aliases are user-set display names for agents and leads. They live outside
 * the repository, under ~/.local/state/herdr-iso-space/aliases.json unless
 * ALIASES_FILE points somewhere else. Writes are tmp file plus rename so a
 * crash never leaves a half-written map behind.
 */

import {
  chmodSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const MAX_ALIAS_LENGTH = 32;
export const MAX_ALIASES = 500;

const PROJECT_ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const DEFAULT_FILE = path.join(
  os.homedir(),
  ".local",
  "state",
  "herdr-iso-space",
  "aliases.json",
);
const MAX_FILE_BYTES = 512 * 1024;
const AGENT_ID_PATTERN = /^[A-Za-z0-9_.:@/-]{1,128}$/;
const CONTROL_PATTERN = /[\u0000-\u001f\u007f-\u009f]/;

export type AliasValidation =
  | { ok: true; alias: string | null }
  | { ok: false; error: string };

/** Trim and bounds-check a rename payload. An empty string clears the alias. */
export function validateAlias(input: unknown): AliasValidation {
  if (typeof input !== "string") {
    return { ok: false, error: "name must be a string" };
  }
  const trimmed = input.trim();
  if (trimmed.length === 0) return { ok: true, alias: null };
  if (CONTROL_PATTERN.test(trimmed)) {
    return { ok: false, error: "name contains control characters" };
  }
  const length = Array.from(trimmed).length;
  if (length < 1 || length > MAX_ALIAS_LENGTH) {
    return { ok: false, error: `name must be 1 to ${MAX_ALIAS_LENGTH} characters` };
  }
  return { ok: true, alias: trimmed };
}

export function isValidAgentId(value: unknown): value is string {
  return typeof value === "string" && AGENT_ID_PATTERN.test(value);
}

export interface AliasStoreOptions {
  /** Absolute path override. Defaults to ALIASES_FILE, then the state dir. */
  file?: string;
  onLog?: (message: string) => void;
}

interface PersistedAliases {
  version?: unknown;
  aliases?: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function isInsideRepo(candidate: string): boolean {
  const resolved = path.resolve(candidate);
  return resolved === PROJECT_ROOT || resolved.startsWith(`${PROJECT_ROOT}${path.sep}`);
}

function resolveFile(override: string | undefined, log: (m: string) => void): string {
  const fromEnv = process.env.ALIASES_FILE?.trim() || null;
  const wanted = override?.trim() || fromEnv || DEFAULT_FILE;
  const resolved = path.resolve(wanted);
  if (isInsideRepo(resolved)) {
    log(
      "aliases: refusing to write inside the repository, using the state directory",
    );
    return DEFAULT_FILE;
  }
  return resolved;
}

export class AliasStore {
  private readonly file: string;
  private readonly log: (message: string) => void;
  private readonly aliases = new Map<string, string>();
  private writeErrorLogged = false;
  private writeFailed = false;

  constructor(options: AliasStoreOptions = {}) {
    this.log = options.onLog ?? (() => {});
    this.file = resolveFile(options.file, this.log);
    this.load();
  }

  /** Absolute path of the backing file. */
  get filePath(): string {
    return this.file;
  }

  /** True when the last write did not reach disk. */
  get hasWriteError(): boolean {
    return this.writeFailed;
  }

  /** Current alias for an agent id, or null. */
  get(agentId: string): string | null {
    return this.aliases.get(agentId) ?? null;
  }

  /** Snapshot of the map, oldest entry first. */
  entries(): Array<[string, string]> {
    return [...this.aliases.entries()];
  }

  /**
   * Store or clear an alias. Returns the stored value. Invalid ids and values
   * are ignored so a corrupt map can never reach the renderer.
   */
  set(agentId: string, alias: string | null): string | null {
    if (!isValidAgentId(agentId)) return this.get(agentId);
    let clean: string | null = null;
    if (alias !== null) {
      const validation = validateAlias(alias);
      if (!validation.ok) return this.get(agentId);
      clean = validation.alias;
    }

    if (clean === null) {
      if (this.aliases.delete(agentId)) this.persist();
      return null;
    }

    const existing = this.aliases.get(agentId);
    if (existing === clean) return existing;

    this.aliases.delete(agentId);
    this.aliases.set(agentId, clean);
    while (this.aliases.size > MAX_ALIASES) {
      const oldest = this.aliases.keys().next();
      if (oldest.done) break;
      this.aliases.delete(oldest.value);
    }
    this.persist();
    return clean;
  }

  private load(): void {
    let size = 0;
    try {
      size = statSync(this.file).size;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== "ENOENT") {
        this.log(`aliases: cannot stat ${this.file}: ${errorMessage(error)}`);
      }
      return;
    }
    if (size > MAX_FILE_BYTES) {
      this.log(`aliases: ignoring oversized map at ${this.file}`);
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(readFileSync(this.file, "utf8")) as unknown;
    } catch (error) {
      this.log(`aliases: ignoring unreadable map at ${this.file}: ${errorMessage(error)}`);
      return;
    }
    if (!isRecord(parsed)) {
      this.log(`aliases: ignoring map with an unexpected shape at ${this.file}`);
      return;
    }

    const payload = parsed as PersistedAliases;
    const source = isRecord(payload.aliases) ? payload.aliases : parsed;
    for (const [agentId, value] of Object.entries(source)) {
      if (agentId === "version" || agentId === "aliases") continue;
      if (!isValidAgentId(agentId)) continue;
      const validation = validateAlias(value);
      if (!validation.ok || validation.alias === null) continue;
      this.aliases.set(agentId, validation.alias);
      if (this.aliases.size >= MAX_ALIASES) break;
    }
  }

  private persist(): void {
    const directory = path.dirname(this.file);
    const tmp = `${this.file}.${process.pid}.${Date.now().toString(36)}.tmp`;
    try {
      mkdirSync(directory, { recursive: true, mode: 0o700 });
      try {
        chmodSync(directory, 0o700);
      } catch {
        // The directory may be owned elsewhere; the file mode still applies.
      }
      const payload = `${JSON.stringify(
        { version: 1, aliases: Object.fromEntries(this.aliases) },
        null,
        2,
      )}\n`;
      writeFileSync(tmp, payload, { mode: 0o600 });
      renameSync(tmp, this.file);
      this.writeErrorLogged = false;
      this.writeFailed = false;
    } catch (error) {
      this.writeFailed = true;
      if (!this.writeErrorLogged) {
        this.writeErrorLogged = true;
        this.log(`aliases: failed to persist ${this.file}: ${errorMessage(error)}`);
      }
      try {
        rmSync(tmp, { force: true });
      } catch {
        // Nothing else to do; the in-memory map still works.
      }
    }
  }
}
