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
  let teams = 0;
  for (const workspace of message.workspaces) {
    for (const key of ["id", "name", "path", "kind", "archetype", "spaceId", "spaceName"]) {
      if (typeof workspace[key] !== "string") throw new Error(`workspace.${key} missing`);
    }
    if (!["workspace", "team"].includes(workspace.kind)) {
      throw new Error(`workspace ${workspace.id} has unknown kind ${workspace.kind}`);
    }
    if (!["office", "lab", "studio", "library", "war-room"].includes(workspace.archetype)) {
      throw new Error(`workspace ${workspace.id} has unknown archetype ${workspace.archetype}`);
    }
    if (workspace.parentAgentId !== null && typeof workspace.parentAgentId !== "string") {
      throw new Error(`workspace ${workspace.id} parentAgentId is not string|null`);
    }
    if (!Array.isArray(workspace.agents) || workspace.agents.length === 0) {
      throw new Error(`workspace ${workspace.id} has no agents`);
    }
    const roomAgents = new Map();
    for (const agent of workspace.agents) {
      for (const key of ["id", "name", "role", "status", "currentTask", "attachCommand", "lastActive", "originalName"]) {
        if (typeof agent[key] !== "string" || agent[key].length === 0) {
          throw new Error(`agent.${key} missing on ${agent.id}`);
        }
      }
      if (!["working", "blocked", "idle", "done", "error"].includes(agent.status)) {
        throw new Error(`agent ${agent.id} has unknown status ${agent.status}`);
      }
      for (const key of ["taskDetail", "taskKind", "parentId", "sessionId", "alias"]) {
        if (agent[key] !== null && typeof agent[key] !== "string") {
          throw new Error(`agent.${key} is not string|null on ${agent.id}`);
        }
      }
      if (!Number.isInteger(agent.depth) || agent.depth < 0) {
        throw new Error(`agent ${agent.id} depth is not a non-negative integer`);
      }
      if (typeof agent.isSubagent !== "boolean") throw new Error(`agent ${agent.id} isSubagent missing`);
      if (typeof agent.isLead !== "boolean") throw new Error(`agent ${agent.id} isLead missing`);
      if (!Number.isInteger(agent.subagentCount) || agent.subagentCount < 0) {
        throw new Error(`agent ${agent.id} subagentCount is not a non-negative integer`);
      }
      if (!Number.isFinite(agent.updatedMs)) throw new Error(`agent ${agent.id} updatedMs missing`);
      if (!Number.isFinite(agent.lastActiveMs)) throw new Error(`agent ${agent.id} lastActiveMs missing`);
      if (agent.alias !== null && agent.name !== agent.alias) {
        throw new Error(`agent ${agent.id} name does not match its alias`);
      }
      if (agent.alias === null && agent.name !== agent.originalName) {
        throw new Error(`agent ${agent.id} name does not match originalName`);
      }
      if (seen.has(agent.id)) throw new Error(`duplicate agent id ${agent.id}`);
      seen.add(agent.id);
      roomAgents.set(agent.id, agent);
      agents += 1;
    }

    if (workspace.kind === "team") {
      teams += 1;
      if (workspace.archetype !== "war-room") {
        throw new Error(`team room ${workspace.id} is not a war room`);
      }
      if (typeof workspace.parentAgentId !== "string") {
        throw new Error(`team room ${workspace.id} has no parentAgentId`);
      }
      if (workspace.id !== `team:${workspace.parentAgentId}`) {
        throw new Error(`team room ${workspace.id} id does not match its lead`);
      }
      const lead = roomAgents.get(workspace.parentAgentId);
      if (!lead) throw new Error(`team room ${workspace.id} has no lead agent`);
      if (!lead.isLead || lead.isSubagent) throw new Error(`team lead ${lead.id} is not a root lead`);
      if (lead.parentId !== null || lead.depth !== 0) {
        throw new Error(`team lead ${lead.id} has a parent or a non-zero depth`);
      }
      if (lead.subagentCount < 1) throw new Error(`team lead ${lead.id} has no subagentCount`);
      for (const agent of workspace.agents) {
        if (agent.id === lead.id) continue;
        if (!agent.isSubagent) throw new Error(`agent ${agent.id} in a team room is not a subagent`);
        if (agent.parentId === null) throw new Error(`subagent ${agent.id} has no parentId`);
        if (agent.depth < 1) throw new Error(`subagent ${agent.id} has depth ${agent.depth}`);
        const parent = roomAgents.get(agent.parentId);
        if (parent && agent.depth !== parent.depth + 1) {
          throw new Error(`subagent ${agent.id} depth does not follow its parent`);
        }
        if (!parent && agent.parentId === lead.sessionId && agent.depth !== 1) {
          throw new Error(`subagent ${agent.id} depth does not follow the lead session`);
        }
        if (agent.attachCommand !== lead.attachCommand) {
          throw new Error(`subagent ${agent.id} attachCommand does not use the lead terminal`);
        }
      }
    } else {
      if (workspace.parentAgentId !== null) {
        throw new Error(`workspace room ${workspace.id} has a parentAgentId`);
      }
      if (workspace.archetype === "war-room") {
        throw new Error(`workspace room ${workspace.id} is a war room`);
      }
      for (const agent of workspace.agents) {
        if (agent.isSubagent) throw new Error(`subagent ${agent.id} leaked into a workspace room`);
        if (agent.isLead) throw new Error(`lead ${agent.id} has no team room`);
        if (agent.parentId !== null || agent.depth !== 0) {
          throw new Error(`terminal ${agent.id} has a parent or a non-zero depth`);
        }
      }
    }
  }
  return { rooms: message.workspaces.length, agents, seen, teams };
}

function describe(message) {
  if (message.type === "STATE_UPDATE") {
    const { rooms, agents, teams } = checkState(message);
    const counts = { working: 0, blocked: 0, idle: 0, done: 0, error: 0 };
    for (const workspace of message.workspaces) {
      for (const agent of workspace.agents) counts[agent.status] += 1;
    }
    return `STATE_UPDATE rooms=${rooms} teams=${teams} agents=${agents} working=${counts.working} blocked=${counts.blocked} idle=${counts.idle} done=${counts.done} error=${counts.error} mode=${message.server.mode}`;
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
