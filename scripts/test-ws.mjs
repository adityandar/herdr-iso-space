#!/usr/bin/env node
/**
 * Minimal WebSocket smoke test for herdr-space.
 *
 * Usage:
 *   node scripts/test-ws.mjs [ws://127.0.0.1:7420/ws] [--messages 2] [--timeout 12000]
 *
 * Exits 0 after the requested number of messages arrive and every STATE_UPDATE
 * passes the contract check. Exits 1 on timeout, socket error, or bad payload.
 */

const args = process.argv.slice(2);
let url = process.env.WS_URL || "ws://127.0.0.1:7420/ws";
let want = 1;
let timeoutMs = Number(process.env.WS_TIMEOUT_MS || 12000);

for (let i = 0; i < args.length; i += 1) {
  const arg = args[i];
  if (arg === "--messages") {
    want = Number(args[++i]);
  } else if (arg === "--timeout") {
    timeoutMs = Number(args[++i]);
  } else if (arg === "--help" || arg === "-h") {
    console.log("node scripts/test-ws.mjs [url] [--messages N] [--timeout MS]");
    process.exit(0);
  } else if (!arg.startsWith("-")) {
    url = arg;
  }
}

if (!Number.isFinite(want) || want < 1) {
  console.error("test-ws: --messages must be a positive number");
  process.exit(1);
}

const started = Date.now();
let received = 0;
let socket;

const timer = setTimeout(() => {
  console.error(`test-ws: timeout after ${timeoutMs}ms, received ${received}/${want}`);
  try { socket?.close(); } catch {}
  process.exit(1);
}, timeoutMs);

function fail(message) {
  console.error(`test-ws: failed: ${message}`);
  clearTimeout(timer);
  try { socket?.close(); } catch {}
  process.exit(1);
}

function checkState(message) {
  if (typeof message.timestamp !== "number") throw new Error("STATE_UPDATE.timestamp missing");
  if (!message.server || typeof message.server.hostname !== "string") {
    throw new Error("STATE_UPDATE.server.hostname missing");
  }
  if (!Array.isArray(message.workspaces)) throw new Error("STATE_UPDATE.workspaces is not an array");
  const seen = new Set();
  let agents = 0;
  for (const workspace of message.workspaces) {
    for (const key of ["id", "name", "path"]) {
      if (typeof workspace[key] !== "string") throw new Error(`workspace.${key} missing`);
    }
    if (!Array.isArray(workspace.agents) || workspace.agents.length === 0) {
      throw new Error(`workspace ${workspace.id} has no agents`);
    }
    for (const agent of workspace.agents) {
      for (const key of ["id", "name", "role", "status", "currentTask", "attachCommand", "lastActive"]) {
        if (typeof agent[key] !== "string") throw new Error(`agent.${key} missing on ${agent.id}`);
      }
      if (!["working", "blocked", "idle", "done", "error"].includes(agent.status)) {
        throw new Error(`agent ${agent.id} has unknown status ${agent.status}`);
      }
      if (!Number.isFinite(agent.lastActiveMs)) throw new Error(`agent ${agent.id} lastActiveMs missing`);
      if (seen.has(agent.id)) throw new Error(`duplicate agent id ${agent.id}`);
      seen.add(agent.id);
      agents += 1;
    }
  }
  return { rooms: message.workspaces.length, agents, seen };
}

function describe(message) {
  if (message.type === "STATE_UPDATE") {
    const { rooms, agents } = checkState(message);
    const counts = { working: 0, blocked: 0, idle: 0, done: 0, error: 0 };
    for (const workspace of message.workspaces) {
      for (const agent of workspace.agents) counts[agent.status] += 1;
    }
    return `STATE_UPDATE rooms=${rooms} agents=${agents} working=${counts.working} blocked=${counts.blocked} idle=${counts.idle} done=${counts.done} error=${counts.error} mode=${message.server.mode}`;
  }
  if (message.type === "HEARTBEAT") {
    if (typeof message.timestamp !== "number") throw new Error("HEARTBEAT.timestamp missing");
    if (!message.server || typeof message.server.uptime !== "string") {
      throw new Error("HEARTBEAT.server.uptime missing");
    }
    return `HEARTBEAT uptime=${message.server.uptime} mode=${message.server.mode}`;
  }
  return `UNKNOWN type=${message.type}`;
}

console.log(`test-ws: connecting to ${url}`);
socket = new WebSocket(url);

socket.addEventListener("open", () => {
  console.log("test-ws: open");
});

socket.addEventListener("message", (event) => {
  const elapsed = Date.now() - started;
  let message;
  try {
    message = JSON.parse(String(event.data));
  } catch (error) {
    fail(`invalid JSON after ${elapsed}ms: ${error.message}`);
    return;
  }
  let line;
  try {
    line = describe(message);
  } catch (error) {
    fail(error.message);
    return;
  }
  received += 1;
  console.log(`test-ws: [${elapsed}ms] ${line}`);
  if (received >= want) {
    clearTimeout(timer);
    socket.close();
    console.log(`test-ws: PASS (${received} message${received === 1 ? "" : "s"})`);
    process.exit(0);
  }
});

socket.addEventListener("error", () => {
  fail("socket error");
});

socket.addEventListener("close", (event) => {
  if (received < want) {
    fail(`socket closed before enough messages (code ${event.code}, received ${received}/${want})`);
  }
});
