(function () {
"use strict";

var doc = document;
var statusLabels = {
working: "Working",
blocked: "Needs input",
idle: "Idle",
done: "Done",
error: "Error"
};
var kindLabels = {
permission: "Permission",
question: "Question",
auth: "Sign in"
};
var themeMeta = [
{ key: "night", label: "Night", preview: ["#05080f", "#0d1524", "#7dd3fc"] },
{ key: "blueprint", label: "Blueprint", preview: ["#061019", "#10293f", "#9bd7ff"] },
{ key: "ember", label: "Ember", preview: ["#0b0908", "#1f1814", "#7dd3fc"] },
{ key: "paper", label: "Paper", preview: ["#f2ede3", "#fffdf8", "#0369a1"] }
];
var THEME_STORAGE = "herdr.theme";
var themeCssTokens = ["--ink-950", "--ink-900", "--ink-850", "--ink-800", "--line", "--line-strong", "--paper", "--paper-dim", "--paper-mute", "--cyan", "--cyan-ink", "--glass", "--glass-border", "--shadow-color"];
var themeStatusTokens = ["--working", "--blocked", "--idle", "--done", "--error"];

var el = {
canvas: doc.getElementById("office"),
conn: doc.getElementById("conn"),
connLabel: doc.getElementById("conn-label"),
serverMeta: doc.getElementById("server-meta"),
statRooms: doc.getElementById("stat-rooms"),
statRoomsWrap: doc.getElementById("stat-rooms-wrap"),
statTeams: doc.getElementById("stat-teams"),
countWorking: doc.getElementById("count-working"),
countBlocked: doc.getElementById("count-blocked"),
countIdle: doc.getElementById("count-idle"),
fitBtn: doc.getElementById("fit-btn"),
themeBtn: doc.getElementById("theme-btn"),
themeName: doc.getElementById("theme-name"),
themeSwatch: doc.getElementById("theme-swatch"),
themeDialog: doc.getElementById("theme-dialog"),
themeOptions: doc.getElementById("theme-options"),
themeStatus: doc.getElementById("theme-status"),
themeError: doc.getElementById("theme-error"),
themeClose: doc.getElementById("theme-close"),
inspector: doc.getElementById("inspector"),
closeBtn: doc.getElementById("inspector-close"),
wsKind: doc.getElementById("inspector-ws-kind"),
wsName: doc.getElementById("inspector-ws-name"),
wsPath: doc.getElementById("inspector-ws-path"),
agentName: doc.getElementById("inspector-agent"),
renameBtn: doc.getElementById("rename-btn"),
status: doc.getElementById("inspector-status"),
statusLabel: doc.getElementById("inspector-status-label"),
role: doc.getElementById("inspector-role"),
agentId: doc.getElementById("inspector-id"),
machineWrap: doc.getElementById("inspector-machine-wrap"),
machine: doc.getElementById("inspector-machine"),
now: doc.getElementById("now"),
task: doc.getElementById("inspector-task"),
taskDetail: doc.getElementById("inspector-task-detail"),
taskKind: doc.getElementById("inspector-kind"),
taskTime: doc.getElementById("inspector-task-time"),
last: doc.getElementById("inspector-last"),
turn: doc.getElementById("inspector-turn"),
progressWrap: doc.getElementById("inspector-progress-wrap"),
progressTrack: doc.getElementById("inspector-progress-track"),
progressBar: doc.getElementById("inspector-progress-bar"),
progressLabel: doc.getElementById("inspector-progress-label"),
teamSection: doc.getElementById("team-section"),
teamRole: doc.getElementById("team-role"),
teamReport: doc.getElementById("team-report"),
teamCount: doc.getElementById("team-count"),
teamSession: doc.getElementById("team-session"),
teamList: doc.getElementById("team-list"),
copyBtn: doc.getElementById("copy-btn"),
copyLabel: doc.getElementById("copy-label"),
copyCommand: doc.getElementById("copy-command"),
centerBtn: doc.getElementById("center-btn"),
grip: doc.getElementById("sheet-grip"),
renameDialog: doc.getElementById("rename-dialog"),
renameForm: doc.getElementById("rename-form"),
renameInput: doc.getElementById("rename-input"),
renameError: doc.getElementById("rename-error"),
renameCurrent: doc.getElementById("rename-current-name"),
renameOriginal: doc.getElementById("rename-original-name"),
renameSave: doc.getElementById("rename-save"),
renameCancel: doc.getElementById("rename-cancel"),
renameReset: doc.getElementById("rename-reset"),
renameLive: doc.getElementById("rename-live"),
stateLayer: doc.getElementById("state-layer"),
loading: doc.getElementById("state-loading"),
empty: doc.getElementById("state-empty"),
error: doc.getElementById("state-error"),
errorTitle: doc.getElementById("error-title"),
errorDetail: doc.getElementById("error-detail"),
retryBtn: doc.getElementById("retry-btn"),
emptyCopyBtn: doc.getElementById("empty-copy-btn"),
emptyCommand: doc.getElementById("empty-command"),
toast: doc.getElementById("toast"),
srAgents: doc.getElementById("sr-agents")
};

var state = {
ws: null,
status: "connecting",
everLive: false,
hasState: false,
hasFitted: false,
attempt: 0,
lastMessageAt: 0,
reconnectTimer: 0,
toastTimer: 0,
inspectorFocusTimer: 0,
server: null,
workspaces: [],
index: new Map(),
inspector: null,
inspectorReturnFocus: null,
engine: null,
engineError: null,
socketError: null,
malformedWarned: false,
drag: null,
rename: null,
teamSignature: "",
theme: {
key: themeMeta[0].key,
pack: null,
packs: {},
cssNames: [],
loading: "",
request: null
}
};

var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
var mobileQuery = window.matchMedia("(max-width: 720px)");

function setText(node, value) {
if (node) node.textContent = value === null || value === undefined ? "" : String(value);
}

function asString(value, fallback) {
return typeof value === "string" && value.length ? value : fallback;
}

function asNumber(value, fallback) {
var n = Number(value);
return Number.isFinite(n) ? n : fallback;
}

function statusOf(value) {
return Object.prototype.hasOwnProperty.call(statusLabels, value) ? value : "idle";
}

function displayName(agent) {
if (!agent) return "Agent";
var alias = asString(agent.alias, "");
if (alias) return alias;
var name = asString(agent.name, "");
if (name) return name;
return asString(agent.originalName, "Agent " + asString(agent.id, ""));
}

function originalName(agent) {
if (!agent) return "Agent";
return asString(agent.originalName, "") || asString(agent.name, "") || "Agent " + asString(agent.id, "");
}

function taskLabel(agent) {
var text = asString(agent && agent.currentTask, "").trim();
text = text.replace(/^(Finished|Failed):\s*/i, "").trim();
return text || "No task reported.";
}

function isSubagent(agent) {
return Boolean(agent && (agent.isSubagent || asString(agent.parentId, "")));
}

function isTeamRoom(workspace) {
return Boolean(workspace && workspace.kind === "team");
}

function isLeadAgent(agent, workspace) {
if (!agent) return false;
if (agent.isLead || asNumber(agent.subagentCount, 0) > 0) return true;
return Boolean(isTeamRoom(workspace) && workspace.parentAgentId && String(workspace.parentAgentId) === String(agent.id));
}

function findLead(agent, workspace) {
if (!agent) return null;
var parentId = asString(agent.parentId, "");
var parent = parentId ? findAgent(parentId) : null;
if (parent && String(parent.agent.id) !== String(agent.id)) return parent;
if (isTeamRoom(workspace) && workspace.parentAgentId && String(workspace.parentAgentId) !== String(agent.id)) {
return findAgent(workspace.parentAgentId, workspace.id) || findAgent(workspace.parentAgentId);
}
return null;
}

function collectSubagents(agent) {
var items = [];
if (!agent) return items;
state.workspaces.forEach(function (ws) {
if (!isTeamRoom(ws) || String(ws.parentAgentId || "") !== String(agent.id)) return;
(ws.agents || []).forEach(function (other) {
if (other && String(other.id) !== String(agent.id)) items.push({ agent: other, workspace: ws });
});
});
return items;
}

function teamContext(agent, workspace) {
var leadIsSelf = isLeadAgent(agent, workspace);
var lead = leadIsSelf ? null : findLead(agent, workspace);
var sessionId = asString(agent.sessionId, "");
if (!isTeamRoom(workspace) && !lead && !leadIsSelf && !sessionId) return null;
var subagents = leadIsSelf ? collectSubagents(agent) : [];
var leadAgent = leadIsSelf ? agent : lead && lead.agent;
var count = 0;
if (leadAgent) count = Math.max(asNumber(leadAgent.subagentCount, 0), leadIsSelf ? subagents.length : collectSubagents(leadAgent).length);
return { isLead: leadIsSelf, lead: lead, sessionId: sessionId, subagents: subagents, subagentCount: count };
}

function normalizeServer(server) {
if (!server || typeof server !== "object") return null;
return {
hostname: asString(server.hostname, ""),
uptime: asString(server.uptime, ""),
mode: asString(server.mode, ""),
version: asString(server.version, "")
};
}

function updateServerLine() {
if (!el.serverMeta) return;
var server = state.server;
if (!server) {
el.serverMeta.hidden = true;
return;
}
var bits = [];
var simulated = server.mode === "mock";
if (server.hostname) bits.push(server.hostname);
if (server.uptime) bits.push("up " + server.uptime);
if (simulated) {
bits.push("simulator");
} else {
if (server.version) bits.push("hc " + server.version);
}
if (!bits.length) {
el.serverMeta.hidden = true;
return;
}
el.serverMeta.textContent = bits.join(" \u00b7 ");
el.serverMeta.title = bits.join(" \u00b7 ");
el.serverMeta.hidden = false;
}

function setConnection(status) {
state.status = status;
if (el.conn) el.conn.setAttribute("data-state", status);
var labels = {
connecting: "Connecting",
live: "Live",
reconnecting: "Reconnecting",
offline: "Offline"
};
setText(el.connLabel, labels[status] || "Connecting");
}

function showPanel(kind, data) {
if (!el.stateLayer) return;
var active = doc.activeElement;
var wasInLayer = Boolean(active && active !== doc.body && el.stateLayer.contains(active));
if (!kind) {
el.stateLayer.hidden = true;
} else {
el.stateLayer.hidden = false;
el.loading.hidden = kind !== "loading";
el.empty.hidden = kind !== "empty";
el.error.hidden = kind !== "error";
if (kind === "error" && data) {
setText(el.errorTitle, data.title || "Can't reach the Herdr bridge");
setText(el.errorDetail, data.detail || "The WebSocket did not connect. Check that the bridge is running, then retry.");
}
}
if (wasInLayer && active && !active.offsetParent) {
if (mobileQuery.matches && doc.body.classList.contains("inspector-open") && el.closeBtn) el.closeBtn.focus({ preventScroll: true });
else if (kind === "empty" && el.emptyCopyBtn) el.emptyCopyBtn.focus({ preventScroll: true });
else if (kind === "error" && el.retryBtn) el.retryBtn.focus({ preventScroll: true });
else if (el.canvas) el.canvas.focus({ preventScroll: true });
}
}

function applyStateLayer() {
if (state.engineError) {
showPanel("error", state.engineError);
return;
}
if (state.socketError) {
showPanel("error", state.socketError);
return;
}
if (!state.hasState) {
showPanel("loading");
return;
}
if (state.workspaces.length === 0) {
showPanel("empty");
return;
}
showPanel(null);
}

function bridgeError(detail) {
state.socketError = {
title: "Can't reach the Herdr bridge",
detail: detail || "The WebSocket did not connect. Check that the bridge is running, then retry."
};
applyStateLayer();
}

function updateControls() {
if (el.fitBtn) {
var canFit = Boolean(state.engine) && state.workspaces.length > 0;
el.fitBtn.disabled = !canFit;
if (state.engineError) el.fitBtn.title = "Office renderer unavailable";
else if (!state.workspaces.length) el.fitBtn.title = "No rooms to fit";
else el.fitBtn.title = "";
if (el.fitBtn.disabled && doc.activeElement === el.fitBtn && el.canvas) {
el.canvas.focus({ preventScroll: true });
}
}
if (el.centerBtn) {
el.centerBtn.disabled = !state.engine || !state.inspector;
}
if (el.renameBtn) {
el.renameBtn.disabled = !state.inspector;
}
}

function initEngine() {
if (state.engine) {
updateControls();
return true;
}
var factory = window.IsoSpace;
if (!factory || typeof factory.create !== "function") {
state.engineError = {
title: "The office renderer is not available",
detail: "iso-engine.js did not load, so the floor cannot be drawn. Live agent data still updates in the HUD. Retry starts the bridge connection again."
};
applyStateLayer();
updateControls();
return false;
}
try {
var options = {
onSelect: handleHit,
reducedMotion: motionQuery.matches
};
if (state.theme.pack && state.theme.pack.scene) options.theme = state.theme.pack.scene;
var created = factory.create(el.canvas, options);
if (!created || typeof created.setState !== "function" || typeof created.fitAll !== "function") {
throw new Error("IsoSpace.create returned an incomplete engine");
}
state.engine = created;
state.engineError = null;
if (typeof state.engine.setState === "function") state.engine.setState(state.workspaces);
if (typeof state.engine.setReducedMotion === "function") state.engine.setReducedMotion(motionQuery.matches);
if (state.theme.pack && typeof state.engine.setTheme === "function") {
state.engine.setTheme(state.theme.pack.scene || null);
}
if (typeof state.engine.fitAll === "function") state.engine.fitAll();
applyStateLayer();
updateControls();
return true;
} catch (err) {
state.engine = null;
state.engineError = {
title: "The office renderer did not start",
detail: "iso-engine.js threw during startup. Reload the page or retry."
};
if (window.console && typeof window.console.warn === "function") {
window.console.warn("Herdr Space: office renderer failed to start", err);
}
applyStateLayer();
updateControls();
return false;
}
}

function findAgent(agentId, workspaceId) {
var key = String(agentId);
var hit = state.index.get(key);
if (hit) {
if (!workspaceId || String(hit.workspace.id) === String(workspaceId)) return hit;
}
for (var i = 0; i < state.workspaces.length; i += 1) {
var ws = state.workspaces[i];
if (!ws || !Array.isArray(ws.agents)) continue;
if (workspaceId && String(ws.id) !== String(workspaceId)) continue;
for (var j = 0; j < ws.agents.length; j += 1) {
var agent = ws.agents[j];
if (agent && String(agent.id) === key) return { agent: agent, workspace: ws };
}
}
return null;
}

function formatRelative(ms, fallback) {
var value = Number(ms);
if (!Number.isFinite(value) || value <= 0) return fallback || "unknown";
var diff = Date.now() - value;
if (diff < 5000) return "just now";
if (diff < 60000) return Math.floor(diff / 1000) + "s ago";
if (diff < 3600000) return Math.floor(diff / 60000) + "m ago";
if (diff < 86400000) return Math.floor(diff / 3600000) + "h ago";
return Math.floor(diff / 86400000) + "d ago";
}

function countAgents() {
var counts = { working: 0, blocked: 0, idle: 0, total: 0, rooms: 0, teams: 0 };
state.workspaces.forEach(function (ws) {
if (!ws) return;
counts.rooms += 1;
if (isTeamRoom(ws)) counts.teams += 1;
if (!Array.isArray(ws.agents)) return;
ws.agents.forEach(function (agent) {
if (!agent) return;
counts.total += 1;
var status = statusOf(agent.status);
if (status === "working") counts.working += 1;
else if (status === "blocked") counts.blocked += 1;
else counts.idle += 1;
});
});
return counts;
}

function updateCounts() {
var counts = countAgents();
setText(el.countWorking, counts.working);
setText(el.countBlocked, counts.blocked);
setText(el.countIdle, counts.idle);
setText(el.statRooms, counts.rooms);
if (el.statTeams) {
if (counts.teams > 0) {
setText(el.statTeams, "\u00b7 " + counts.teams + (counts.teams === 1 ? " team" : " teams"));
el.statTeams.hidden = false;
} else {
setText(el.statTeams, "");
el.statTeams.hidden = true;
}
}
if (el.statRoomsWrap) {
var label = "Rooms: " + counts.rooms;
if (counts.teams > 0) label += ", team rooms: " + counts.teams;
el.statRoomsWrap.setAttribute("title", label);
el.statRoomsWrap.setAttribute("aria-label", label);
}
if (counts.working > 0) {
doc.title = counts.working + " working \u00b7 Herdr Space";
} else if (counts.blocked > 0) {
doc.title = counts.blocked + " needs input \u00b7 Herdr Space";
} else if (counts.total > 0) {
doc.title = counts.total + " agents \u00b7 Herdr Space";
} else {
doc.title = "Herdr Space";
}
}

function buildIndex() {
var index = new Map();
state.workspaces.forEach(function (ws) {
if (!ws || !Array.isArray(ws.agents)) return;
ws.agents.forEach(function (agent) {
if (!agent || agent.id === null || agent.id === undefined) return;
index.set(String(agent.id), { agent: agent, workspace: ws });
});
});
state.index = index;
}

function agentButtonLabel(agent, workspace, status) {
var parts = [displayName(agent), asString(agent.role, "Agent"), statusLabels[status]];
var roomName = asString(workspace.name, "workspace");
if (isTeamRoom(workspace)) parts.push("in team room " + roomName);
else parts.push("in " + roomName);
var company = teamContext(agent, workspace);
if (agent.isSubagent && asNumber(agent.depth, 0) > 0) {
parts.push("level " + (asNumber(agent.depth, 0) + 1));
}
if (company && company.lead && String(company.lead.agent.id) !== String(agent.id)) {
parts.push("reports to " + displayName(company.lead.agent));
} else if (company && company.isLead && company.subagentCount > 0) {
parts.push("leads " + company.subagentCount + " " + (company.subagentCount === 1 ? "subagent" : "subagents"));
}
parts.push("task " + taskLabel(agent));
return parts.join(", ");
}

function updateAgentButton(button, agent, workspace, status) {
var label = agentButtonLabel(agent, workspace, status);
button.textContent = label;
button.setAttribute("aria-label", label);
}

function createAgentButton(agent, workspace, status) {
var button = doc.createElement("button");
button.type = "button";
button.className = "sr-agent-btn";
button.setAttribute("data-agent-id", String(agent.id));
button.setAttribute("data-workspace-id", String(workspace.id));
updateAgentButton(button, agent, workspace, status);
button.addEventListener("click", function () {
focusAgent(agent.id);
openInspector(String(agent.id), String(workspace.id), button);
});
return button;
}

function renderAgentList() {
if (!el.srAgents) return;
var desired = [];
state.workspaces.forEach(function (ws) {
if (!ws || !Array.isArray(ws.agents)) return;
ws.agents.forEach(function (agent) {
if (!agent || agent.id === null || agent.id === undefined) return;
desired.push({ agent: agent, workspace: ws, status: statusOf(agent.status) });
});
});

var existing = Array.prototype.slice.call(el.srAgents.querySelectorAll("button.sr-agent-btn"));
var sameShape = existing.length === desired.length;
if (sameShape) {
for (var i = 0; i < desired.length; i += 1) {
if (existing[i].getAttribute("data-agent-id") !== String(desired[i].agent.id) ||
existing[i].getAttribute("data-workspace-id") !== String(desired[i].workspace.id)) {
sameShape = false;
break;
}
}
}

if (sameShape) {
desired.forEach(function (item, index) {
updateAgentButton(existing[index], item.agent, item.workspace, item.status);
});
} else {
var active = doc.activeElement;
var activeButton = active && active.classList && active.classList.contains("sr-agent-btn") ? active : null;
var activeAgent = activeButton ? activeButton.getAttribute("data-agent-id") : null;
var activeWorkspace = activeButton ? activeButton.getAttribute("data-workspace-id") : null;

var fragment = doc.createDocumentFragment();
desired.forEach(function (item) {
var li = doc.createElement("li");
li.appendChild(createAgentButton(item.agent, item.workspace, item.status));
fragment.appendChild(li);
});
el.srAgents.replaceChildren(fragment);

if (activeButton) {
var restored = null;
var buttons = el.srAgents.querySelectorAll("button.sr-agent-btn");
for (var j = 0; j < buttons.length; j += 1) {
if (buttons[j].getAttribute("data-agent-id") === activeAgent &&
buttons[j].getAttribute("data-workspace-id") === activeWorkspace) {
restored = buttons[j];
break;
}
}
if (restored) restored.focus({ preventScroll: true });
else if (el.canvas) el.canvas.focus({ preventScroll: true });
}
}
updateAgentListSelection();
}

function updateAgentListSelection() {
if (!el.srAgents) return;
var buttons = el.srAgents.querySelectorAll("button[data-agent-id]");
for (var i = 0; i < buttons.length; i += 1) {
var active = state.inspector && buttons[i].getAttribute("data-agent-id") === state.inspector.agentId;
if (active) buttons[i].setAttribute("aria-current", "true");
else buttons[i].removeAttribute("aria-current");
}
}

function resetCopyFeedback(button, labelNode, defaultLabel) {
if (!button || !labelNode) return;
if (button.copyTimer) {
window.clearTimeout(button.copyTimer);
button.copyTimer = 0;
}
button.classList.remove("is-copied");
button.setAttribute("data-label", defaultLabel);
labelNode.textContent = defaultLabel;
}

function renderTask(agent, status) {
var task = taskLabel(agent);
setText(el.task, task);
el.task.title = task;
var detail = asString(agent.taskDetail, "").trim();
if (detail === task) detail = "";
setText(el.taskDetail, detail);
el.taskDetail.hidden = !detail;
var kind = asString(agent.taskKind, "");
if (Object.prototype.hasOwnProperty.call(kindLabels, kind)) {
setText(el.taskKind, kindLabels[kind]);
el.taskKind.setAttribute("data-kind", kind);
el.taskKind.hidden = false;
} else {
setText(el.taskKind, "");
el.taskKind.removeAttribute("data-kind");
el.taskKind.hidden = true;
}
if (el.now) el.now.setAttribute("data-status", status);
}

function renderTimes(agent) {
var lastMs = asNumber(agent.lastActiveMs, 0);
var relative = formatRelative(lastMs, asString(agent.lastActive, "unknown"));
setText(el.last, relative);
setText(el.taskTime, relative);
if (lastMs > 0) {
var absolute = new Date(lastMs).toLocaleString();
el.last.title = absolute;
el.taskTime.title = absolute;
} else {
el.last.removeAttribute("title");
el.taskTime.removeAttribute("title");
}
}

function renderReport(agent, info) {
if (!el.teamReport) return;
if (info.lead) setText(el.teamReport, displayName(info.lead.agent));
else setText(el.teamReport, asString(agent.parentId, "") ? "Parent left the floor" : "Top level");
}

function renderTeamList(items, lead) {
if (!el.teamList) return;
if (!items.length) {
el.teamList.hidden = true;
el.teamList.replaceChildren();
state.teamSignature = "";
return;
}
var signature = items.map(function (item) {
return item.agent.id + ":" + displayName(item.agent) + ":" + statusOf(item.agent.status);
}).join("|");
if (signature === state.teamSignature && !el.teamList.hidden) return;
state.teamSignature = signature;

var active = doc.activeElement;
var activeId = active && el.teamList.contains(active) ? active.getAttribute("data-agent-id") : null;
var fragment = doc.createDocumentFragment();
items.forEach(function (item) {
var status = statusOf(item.agent.status);
var li = doc.createElement("li");
var button = doc.createElement("button");
button.type = "button";
button.className = "team-agent";
button.setAttribute("data-agent-id", String(item.agent.id));
button.setAttribute("data-workspace-id", String(item.workspace.id));
button.setAttribute("data-status", status);
button.setAttribute("data-label", statusLabels[status]);
button.setAttribute("aria-label", "Open " + displayName(item.agent) + ", " + statusLabels[status]);
button.textContent = displayName(item.agent);
button.addEventListener("click", function () {
selectAgent(item.agent.id, item.workspace.id, button);
});
li.appendChild(button);
fragment.appendChild(li);
});
el.teamList.replaceChildren(fragment);
el.teamList.hidden = false;
el.teamList.setAttribute("aria-label", "Subagents of " + displayName(lead));
if (activeId) {
var buttons = el.teamList.querySelectorAll("button[data-agent-id]");
for (var i = 0; i < buttons.length; i += 1) {
if (buttons[i].getAttribute("data-agent-id") === activeId) {
buttons[i].focus({ preventScroll: true });
break;
}
}
}
}

function renderTeam(agent, workspace) {
if (!el.teamSection) return;
var info = teamContext(agent, workspace);
if (!info) {
el.teamSection.hidden = true;
if (el.teamList) {
el.teamList.hidden = true;
el.teamList.replaceChildren();
}
state.teamSignature = "";
return;
}
el.teamSection.hidden = false;
setText(el.teamRole, info.isLead ? "Lead" : isSubagent(agent) ? "Subagent" : "Terminal");
renderReport(agent, info);
setText(el.teamCount, info.subagentCount ? info.subagentCount + " total" : "None");
setText(el.teamSession, info.sessionId || "Not reported");
if (info.sessionId) el.teamSession.title = info.sessionId;
else el.teamSession.removeAttribute("title");
renderTeamList(info.isLead ? info.subagents : [], agent);
}

function renderInspector(agent, workspace) {
var status = statusOf(agent.status);
setText(el.wsKind, isTeamRoom(workspace) ? "Team room" : "Workspace");
setText(el.wsName, asString(workspace.name, "Untitled workspace"));
setText(el.wsPath, asString(workspace.path, "No path reported"));
el.wsPath.title = asString(workspace.path, "");
var name = displayName(agent);
setText(el.agentName, name);
setText(el.statusLabel, statusLabels[status]);
el.status.setAttribute("data-status", status);
setText(el.role, asString(agent.role, "Agent"));
setText(el.agentId, asString(agent.id, "unknown"));

var machine = asString(agent.machine, "");
if (machine) {
setText(el.machine, machine);
el.machineWrap.hidden = false;
} else {
setText(el.machine, "");
el.machineWrap.hidden = true;
}

renderTask(agent, status);
renderTimes(agent);
setText(el.turn, asNumber(agent.turn, 0));

var progress = agent.progress;
if (progress !== null && progress !== undefined && Number.isFinite(Number(progress))) {
var pct = Math.max(0, Math.min(100, Math.round(Number(progress))));
el.progressWrap.hidden = false;
setText(el.progressLabel, pct + "%");
el.progressBar.style.width = pct + "%";
el.progressTrack.setAttribute("aria-valuenow", String(pct));
el.progressTrack.setAttribute("aria-valuetext", pct + " percent");
} else {
el.progressWrap.hidden = true;
el.progressBar.style.width = "0%";
el.progressTrack.setAttribute("aria-valuenow", "0");
el.progressTrack.removeAttribute("aria-valuetext");
}

var command = asString(agent.attachCommand, "hc attach " + asString(agent.id, ""));
setText(el.copyCommand, command);
el.copyBtn.setAttribute("data-command", command);
el.copyBtn.setAttribute("aria-label", "Copy command " + command);
if (!el.copyBtn.classList.contains("is-copied")) {
setText(el.copyLabel, "Copy command");
}

if (el.renameBtn) {
el.renameBtn.disabled = false;
el.renameBtn.setAttribute("aria-label", "Rename " + name);
}
renderTeam(agent, workspace);
}

function openInspector(agentId, workspaceId, trigger) {
var hit = findAgent(agentId, workspaceId);
if (!hit) return;
var key = String(agentId);
var wsKey = String(hit.workspace.id);
var changed = !state.inspector || state.inspector.agentId !== key || state.inspector.workspaceId !== wsKey;

if (!state.inspector) {
var active = doc.activeElement;
if (trigger && typeof trigger.focus === "function") state.inspectorReturnFocus = trigger;
else if (active && active !== doc.body) state.inspectorReturnFocus = active;
else state.inspectorReturnFocus = el.canvas;
}

state.inspector = { agentId: key, workspaceId: wsKey };
if (changed) resetCopyFeedback(el.copyBtn, el.copyLabel, "Copy command");
renderInspector(hit.agent, hit.workspace);

el.inspector.inert = false;
el.inspector.setAttribute("aria-hidden", "false");
el.inspector.classList.add("is-open");
doc.body.classList.add("inspector-open");

if (state.engine && typeof state.engine.setSelectedAgent === "function") {
state.engine.setSelectedAgent(key);
}
updateAgentListSelection();
updateControls();

if (changed) {
window.clearTimeout(state.inspectorFocusTimer);
state.inspectorFocusTimer = window.setTimeout(function () {
if (state.inspector && el.closeBtn) el.closeBtn.focus({ preventScroll: true });
}, 40);
}
}

function closeInspector(options) {
if (!state.inspector) return;
var restore = !options || options.restoreFocus !== false;
var target = state.inspectorReturnFocus;
closeRename({ restoreFocus: false, silent: true });
state.inspector = null;
window.clearTimeout(state.inspectorFocusTimer);
state.inspectorFocusTimer = 0;

el.inspector.setAttribute("aria-hidden", "true");
el.inspector.inert = true;
el.inspector.classList.remove("is-open");
doc.body.classList.remove("inspector-open");
resetCopyFeedback(el.copyBtn, el.copyLabel, "Copy command");
updateAgentListSelection();
updateControls();

if (state.engine && typeof state.engine.setSelectedAgent === "function") {
state.engine.setSelectedAgent(null);
}

state.inspectorReturnFocus = null;
if (restore && target && doc.contains(target) && !target.closest("[inert]")) {
target.focus({ preventScroll: true });
} else if (el.canvas) {
el.canvas.focus({ preventScroll: true });
}
}

function syncInspector() {
if (!state.inspector) return;
var hit = findAgent(state.inspector.agentId, state.inspector.workspaceId);
if (!hit) {
var wasRenaming = Boolean(state.rename);
closeInspector({ restoreFocus: false });
if (wasRenaming) toast("Agent left the floor. Name not saved.", 3600);
return;
}
renderInspector(hit.agent, hit.workspace);
}

function refreshRelativeTime() {
if (!state.inspector) return;
var hit = findAgent(state.inspector.agentId, state.inspector.workspaceId);
if (!hit) return;
renderTimes(hit.agent);
}

function focusOffset() {
return mobileQuery.matches ? -Math.round(window.innerHeight * 0.25) : 0;
}

function focusAgent(id) {
if (!state.engine || typeof state.engine.focusAgent !== "function") return;
state.engine.focusAgent(String(id), focusOffset());
}

function selectAgent(agentId, workspaceId, trigger) {
focusAgent(agentId);
openInspector(agentId, workspaceId, trigger);
}

function handleHit(hit) {
if (!hit || !hit.type) {
if (state.inspector) closeInspector();
return;
}
if (hit.type === "agent") {
focusAgent(hit.agentId);
openInspector(hit.agentId, hit.workspaceId, el.canvas);
} else if (hit.type === "room") {
if (state.engine && typeof state.engine.focusWorkspace === "function") {
state.engine.focusWorkspace(hit.workspaceId);
}
if (state.inspector) closeInspector();
}
}

function handleStateMessage(message) {
state.hasState = true;
state.workspaces = Array.isArray(message.workspaces) ? message.workspaces : [];
if (state.workspaces.length === 0) state.hasFitted = false;
state.server = normalizeServer(message.server) || state.server;
buildIndex();
updateServerLine();
if (state.engine && typeof state.engine.setState === "function") {
state.engine.setState(state.workspaces);
if (!state.hasFitted && state.workspaces.length > 0 && typeof state.engine.fitAll === "function") {
state.engine.fitAll();
state.hasFitted = true;
}
}
updateCounts();
renderAgentList();
syncInspector();
updateControls();
applyStateLayer();
}

function handleHeartbeat(message) {
state.server = normalizeServer(message.server) || state.server;
updateServerLine();
applyStateLayer();
}

function warnMalformed() {
if (state.malformedWarned) return;
state.malformedWarned = true;
if (window.console && typeof window.console.warn === "function") {
window.console.warn("Herdr Space: ignored a malformed server message");
}
}

function markLive() {
state.everLive = true;
state.attempt = 0;
state.lastMessageAt = Date.now();
state.socketError = null;
if (state.status !== "live") setConnection("live");
}

function handleMessage(raw) {
var message;
try {
message = JSON.parse(String(raw));
} catch (err) {
warnMalformed();
return;
}
if (!message || typeof message !== "object") {
warnMalformed();
return;
}
markLive();
if (message.type === "STATE_UPDATE") {
handleStateMessage(message);
} else if (message.type === "HEARTBEAT") {
handleHeartbeat(message);
} else {
warnMalformed();
}
}

function socketUrl() {
var protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
return protocol + "//" + window.location.host + "/ws";
}

function send(message) {
if (!state.ws || state.ws.readyState !== 1) return false;
try {
state.ws.send(JSON.stringify(message));
return true;
} catch (err) {
return false;
}
}

function clearReconnect() {
if (state.reconnectTimer) {
window.clearTimeout(state.reconnectTimer);
state.reconnectTimer = 0;
}
}

function scheduleReconnect() {
clearReconnect();
if (!navigator.onLine) {
setConnection("offline");
return;
}
setConnection("reconnecting");
var base = Math.min(800 * Math.pow(2, state.attempt), 8000);
var jitter = base * 0.18;
var delay = Math.max(400, Math.min(8000, Math.round(base + (Math.random() * 2 - 1) * jitter)));
state.attempt = Math.min(state.attempt + 1, 10);
state.reconnectTimer = window.setTimeout(function () {
state.reconnectTimer = 0;
connect(false);
}, delay);
}

function connect(manual) {
if (manual) {
clearReconnect();
state.attempt = 0;
}

if (state.ws) {
if (!manual) return;
var old = state.ws;
state.ws = null;
try {
old.close();
} catch (err) {
state.ws = null;
}
}

if (!("WebSocket" in window) || typeof window.WebSocket !== "function") {
setConnection("offline");
state.socketError = {
title: "Can't reach the Herdr bridge",
detail: "This browser did not provide a WebSocket. The HUD shell is still available, but live data cannot arrive."
};
applyStateLayer();
return;
}

if (!navigator.onLine) {
setConnection("offline");
bridgeError("This device is offline. The office reconnects when the network returns.");
return;
}

var socket;
try {
socket = new WebSocket(socketUrl());
} catch (err) {
state.ws = null;
setConnection("offline");
state.socketError = {
title: "Can't reach the Herdr bridge",
detail: "The WebSocket could not be opened. Check that the bridge is running, then retry."
};
applyStateLayer();
scheduleReconnect();
return;
}

state.ws = socket;
if (manual) state.socketError = null;
setConnection(state.everLive || state.attempt > 0 ? "reconnecting" : "connecting");
applyStateLayer();

socket.onopen = function () {
if (state.ws !== socket) return;
state.everLive = true;
state.attempt = 0;
state.socketError = null;
state.lastMessageAt = Date.now();
setConnection("live");
applyStateLayer();
send({ type: "REFRESH" });
};

socket.onmessage = function (event) {
if (state.ws !== socket) return;
handleMessage(event.data);
};

socket.onclose = function () {
if (state.ws !== socket) return;
state.ws = null;

if (!navigator.onLine) {
setConnection("offline");
bridgeError("This device is offline. The office reconnects when the network returns.");
return;
}

setConnection("reconnecting");
if (!state.everLive) {
bridgeError("The WebSocket did not connect. Check that the bridge is running, then retry.");
} else {
state.socketError = null;
applyStateLayer();
}
scheduleReconnect();
};
}

function forceReconnect() {
clearReconnect();
var socket = state.ws;
state.ws = null;
if (socket) {
try {
socket.close();
} catch (err) {
state.ws = null;
}
}
setConnection("reconnecting");
if (!state.everLive || !state.hasState) bridgeError("The bridge went quiet. Reconnecting now.");
else toast("Bridge went quiet. Reconnecting.", 2200);
connect(false);
}

function retry() {
if (state.engineError) initEngine();
state.socketError = null;
state.attempt = 0;
if (!state.hasState) showPanel("loading");
else applyStateLayer();
connect(true);
}

function selectContents(node) {
if (!node) return;
var range = doc.createRange();
range.selectNodeContents(node);
var selection = window.getSelection();
if (!selection) return;
selection.removeAllRanges();
selection.addRange(range);
}

function legacyCopy(text) {
var area = doc.createElement("textarea");
area.value = text;
area.setAttribute("readonly", "");
area.setAttribute("aria-hidden", "true");
area.style.position = "fixed";
area.style.top = "-1000px";
area.style.left = "-1000px";
area.style.opacity = "0";
doc.body.appendChild(area);
area.select();
area.setSelectionRange(0, text.length);
var copied = false;
try {
copied = doc.execCommand("copy");
} catch (err) {
copied = false;
}
doc.body.removeChild(area);
if (!copied) throw new Error("copy failed");
}

function writeClipboard(text) {
if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
return navigator.clipboard.writeText(text).catch(function () {
legacyCopy(text);
});
}
return new Promise(function (resolve, reject) {
try {
legacyCopy(text);
resolve();
} catch (err) {
reject(err);
}
});
}

function toast(message, duration) {
if (!el.toast) return;
el.toast.textContent = message;
el.toast.classList.add("is-visible");
if (state.toastTimer) window.clearTimeout(state.toastTimer);
state.toastTimer = window.setTimeout(function () {
el.toast.classList.remove("is-visible");
state.toastTimer = 0;
}, duration || 2600);
}

function flashCopied(button, labelNode, defaultLabel) {
if (!button || !labelNode) return;
if (button.copyTimer) window.clearTimeout(button.copyTimer);
button.classList.add("is-copied");
labelNode.textContent = "Copied";
button.copyTimer = window.setTimeout(function () {
button.classList.remove("is-copied");
labelNode.textContent = defaultLabel;
button.copyTimer = 0;
}, 1600);
}

function doCopy(text, button, labelNode, commandNode) {
var defaultLabel = button.getAttribute("data-label") || "Copy command";
writeClipboard(text).then(function () {
flashCopied(button, labelNode, defaultLabel);
toast("Copied " + text);
}).catch(function () {
selectContents(commandNode);
toast(mobileQuery.matches ? "Select the command and copy it" : "Press Ctrl+C to copy", 4200);
});
}

function themeEntry(key) {
for (var i = 0; i < themeMeta.length; i += 1) {
if (themeMeta[i].key === key) return themeMeta[i];
}
return null;
}

function themeLabel(key) {
var entry = themeEntry(key);
return entry ? entry.label : themeMeta[0].label;
}

function themeVersion() {
var meta = doc.querySelector('meta[name="herdr-version"]');
var version = meta ? asString(meta.getAttribute("content"), "") : "";
return version || "1";
}

function storedThemeKey() {
try {
var stored = window.localStorage.getItem(THEME_STORAGE);
if (stored && themeEntry(stored)) return stored;
} catch (err) {
/* Storage can be blocked; the default theme still applies. */
}
return themeMeta[0].key;
}

function rememberTheme(key) {
try {
window.localStorage.setItem(THEME_STORAGE, key);
return true;
} catch (err) {
return false;
}
}

function themeSwatch(colors) {
var swatch = doc.createElement("span");
swatch.className = "theme-swatch";
swatch.setAttribute("aria-hidden", "true");
for (var i = 0; i < 3; i += 1) {
var band = doc.createElement("i");
band.style.backgroundColor = colors[i] || colors[0] || "transparent";
swatch.appendChild(band);
}
return swatch;
}

function paintThemeSwatch(node, colors) {
if (!node) return;
var bands = node.children;
for (var i = 0; i < bands.length; i += 1) {
bands[i].style.backgroundColor = colors[i] || colors[0] || "transparent";
}
}

function themePackValid(pack) {
if (!pack || typeof pack !== "object") return false;
if (pack.colorScheme !== "dark" && pack.colorScheme !== "light") return false;
if (!pack.scene || typeof pack.scene !== "object") return false;
if (!pack.css || typeof pack.css !== "object") return false;
if (!Array.isArray(pack.preview) || typeof pack.preview[0] !== "string") return false;
var tokens = pack.colorScheme === "light" ? themeCssTokens.concat(themeStatusTokens) : themeCssTokens;
for (var i = 0; i < tokens.length; i += 1) {
var value = pack.css[tokens[i]];
if (typeof value !== "string" || !value) return false;
}
return true;
}

function setThemeStatus(message) {
if (el.themeStatus) el.themeStatus.textContent = message || "";
}

function setThemeError(message) {
if (!el.themeError) return;
el.themeError.textContent = message || "";
el.themeError.hidden = !message;
}

function updateThemeTrigger() {
var shown = themeEntry(state.theme.loading) ? state.theme.loading : state.theme.key;
var entry = themeEntry(shown) || themeMeta[0];
setText(el.themeName, entry.label);
if (el.themeBtn) {
el.themeBtn.setAttribute("aria-label", "Theme: " + entry.label);
if (state.theme.loading) el.themeBtn.setAttribute("aria-busy", "true");
else el.themeBtn.removeAttribute("aria-busy");
}
paintThemeSwatch(el.themeSwatch, entry.preview);
}

function renderThemeOptions() {
if (!el.themeOptions) return;
if (el.themeOptions.children.length) {
updateThemeOptions();
return;
}
var fragment = doc.createDocumentFragment();
themeMeta.forEach(function (entry) {
var button = doc.createElement("button");
button.type = "button";
button.className = "theme-option";
button.setAttribute("data-theme", entry.key);
button.appendChild(themeSwatch(entry.preview));
var name = doc.createElement("span");
name.className = "theme-option-name";
name.textContent = entry.label;
var slot = doc.createElement("span");
slot.className = "theme-option-state";
button.appendChild(name);
button.appendChild(slot);
button.addEventListener("click", function () {
activateTheme(entry.key);
});
fragment.appendChild(button);
});
el.themeOptions.replaceChildren(fragment);
updateThemeOptions();
}

function updateThemeOptions() {
if (!el.themeOptions) return;
var theme = state.theme;
if (theme.loading) el.themeOptions.setAttribute("aria-busy", "true");
else el.themeOptions.removeAttribute("aria-busy");
var buttons = el.themeOptions.querySelectorAll(".theme-option");
for (var i = 0; i < buttons.length; i += 1) {
var key = buttons[i].getAttribute("data-theme");
var slot = buttons[i].querySelector(".theme-option-state");
var loading = theme.loading === key;
if (key === theme.key) buttons[i].setAttribute("aria-pressed", "true");
else buttons[i].setAttribute("aria-pressed", "false");
if (loading) {
buttons[i].setAttribute("aria-busy", "true");
if (slot) slot.textContent = "Loading";
} else {
buttons[i].removeAttribute("aria-busy");
if (slot) slot.textContent = key === theme.key ? "Current" : "";
}
if (theme.loading) buttons[i].setAttribute("aria-disabled", "true");
else buttons[i].removeAttribute("aria-disabled");
}
}

function focusThemeTrigger() {
if (el.themeBtn) el.themeBtn.focus({ preventScroll: true });
}

function openThemeDialog() {
if (!el.themeDialog || el.themeDialog.open) return;
renderThemeOptions();
setThemeError("");
setThemeStatus(state.theme.loading ? "Loading " + themeLabel(state.theme.loading) + "." : "");
el.themeBtn.setAttribute("aria-expanded", "true");
el.themeDialog.showModal();
var active = el.themeOptions.querySelector('[data-theme="' + state.theme.key + '"]');
if (active) active.focus();
}

function closeThemeDialog() {
if (!el.themeDialog || !el.themeDialog.open || state.theme.loading) return;
el.themeDialog.close();
}

function themeDialogClosed() {
if (el.themeBtn) el.themeBtn.setAttribute("aria-expanded", "false");
setThemeStatus("");
setThemeError("");
updateThemeOptions();
var active = doc.activeElement;
if (!active || active === doc.body) focusThemeTrigger();
}

function loadThemePack(key) {
var theme = state.theme;
if (theme.packs[key]) return Promise.resolve(theme.packs[key]);
if (theme.request) return theme.request;
var request = new Promise(function (resolve, reject) {
var script = doc.createElement("script");
var finish = function (pack, reason) {
if (script.parentNode) script.parentNode.removeChild(script);
if (pack) {
theme.packs[key] = pack;
resolve(pack);
} else {
reject(new Error(reason));
}
};
script.src = "/themes/" + key + ".js?v=" + encodeURIComponent(themeVersion());
script.async = true;
script.onload = function () {
var factory = window.IsoSpace;
var pack = factory && typeof factory.getTheme === "function" ? factory.getTheme(key) : null;
if (themePackValid(pack)) finish(pack);
else finish(null, "theme pack is incomplete");
};
script.onerror = function () {
finish(null, "theme pack failed to load");
};
theme.loading = key;
doc.head.appendChild(script);
});
theme.request = request;
var settled = function () {
if (theme.request !== request) return;
theme.request = null;
theme.loading = "";
};
request.then(settled, settled);
return request;
}

function applyTheme(key, pack) {
var root = doc.documentElement;
var theme = state.theme;
for (var i = 0; i < theme.cssNames.length; i += 1) {
root.style.removeProperty(theme.cssNames[i]);
}
theme.cssNames = [];
Object.keys(pack.css).forEach(function (name) {
if (name.slice(0, 2) !== "--") return;
var value = pack.css[name];
if (typeof value !== "string" || !value) return;
root.style.setProperty(name, String(value));
theme.cssNames.push(name);
});
root.dataset.theme = key;
var scheme = pack.colorScheme === "light" ? "light" : "dark";
root.style.colorScheme = scheme;
var schemeMeta = doc.querySelector('meta[name="color-scheme"]');
if (schemeMeta) schemeMeta.setAttribute("content", scheme);
var colorMeta = doc.querySelector('meta[name="theme-color"]');
var background = asString(pack.preview[0], "");
if (colorMeta && background) colorMeta.setAttribute("content", background);
theme.key = key;
theme.pack = pack;
if (state.engine && typeof state.engine.setTheme === "function") {
try {
state.engine.setTheme(pack.scene || null);
} catch (err) {
if (window.console && typeof window.console.warn === "function") {
window.console.warn("Herdr Space: the office renderer rejected theme tokens", err);
}
}
}
var remembered = rememberTheme(key);
updateThemeTrigger();
return remembered;
}

function themeToast(key, remembered) {
var message = "Theme set to " + themeLabel(key) + ".";
return remembered ? message : message + " It will reset when you reload.";
}

function finishTheme(key, pack) {
var remembered = applyTheme(key, pack);
updateThemeOptions();
setThemeStatus("");
if (el.themeDialog && el.themeDialog.open) el.themeDialog.close();
focusThemeTrigger();
toast(themeToast(key, remembered));
}

function activateTheme(key) {
var theme = state.theme;
if (theme.loading || !themeEntry(key)) return;
if (theme.packs[key]) {
finishTheme(key, theme.packs[key]);
return;
}
theme.loading = key;
setThemeError("");
setThemeStatus("Loading " + themeLabel(key) + ".");
updateThemeOptions();
updateThemeTrigger();
loadThemePack(key).then(function (pack) {
var remembered = applyTheme(key, pack);
updateThemeOptions();
setThemeStatus("");
if (el.themeDialog && el.themeDialog.open) el.themeDialog.close();
focusThemeTrigger();
toast(themeToast(key, remembered));
}, function () {
updateThemeOptions();
updateThemeTrigger();
setThemeStatus("");
setThemeError(themeLabel(key) + " did not load. " + themeLabel(state.theme.key) + " is still active.");
});
}

function startTheme() {
var key = storedThemeKey();
state.theme.loading = key;
updateThemeTrigger();
loadThemePack(key).then(function (pack) {
applyTheme(key, pack);
updateThemeOptions();
if (el.themeDialog && el.themeDialog.open) setThemeStatus("");
}, function () {
updateThemeOptions();
updateThemeTrigger();
if (el.themeDialog && el.themeDialog.open) {
setThemeStatus("");
setThemeError("The saved theme did not load. " + themeLabel(themeMeta[0].key) + " is active.");
} else if (key !== themeMeta[0].key) {
toast("The saved theme did not load. " + themeLabel(themeMeta[0].key) + " is active.", 4200);
}
});
}

function isTypingTarget(target) {
if (!target || !target.tagName) return false;
var tag = target.tagName.toLowerCase();
if (tag === "input" || tag === "textarea" || tag === "select") return true;
return Boolean(target.isContentEditable);
}

function renameTarget() {
if (!state.inspector) return null;
return findAgent(state.inspector.agentId, state.inspector.workspaceId);
}

function setRenameLive(message) {
if (el.renameLive) el.renameLive.textContent = message || "";
}

function showRenameError(message) {
if (!el.renameError) return;
setText(el.renameError, message || "");
el.renameError.hidden = !message;
if (el.renameInput) {
if (message) el.renameInput.setAttribute("aria-invalid", "true");
else el.renameInput.removeAttribute("aria-invalid");
}
}

function setRenamePending(pending) {
if (!state.rename) return;
state.rename.pending = pending;
if (el.renameForm) el.renameForm.setAttribute("aria-busy", pending ? "true" : "false");
el.renameInput.disabled = pending;
el.renameSave.disabled = pending;
el.renameCancel.disabled = pending;
el.renameReset.disabled = pending || !state.rename.canReset;
setText(el.renameSave, pending ? "Saving" : "Save");
}

function openRename() {
var hit = renameTarget();
if (!hit || !el.renameDialog || el.renameDialog.open) return;
var display = displayName(hit.agent);
var original = originalName(hit.agent);
var hasAlias = Boolean(asString(hit.agent.alias, "")) || display !== original;
state.rename = {
agentId: String(hit.agent.id),
workspaceId: String(hit.workspace.id),
pending: false,
canReset: hasAlias
};
setText(el.renameCurrent, display);
setText(el.renameOriginal, original);
el.renameInput.value = display;
el.renameInput.placeholder = original;
setRenamePending(false);
el.renameSave.setAttribute("aria-label", "Save name for " + display);
el.renameReset.setAttribute("aria-label", "Reset name to " + original);
showRenameError("");
setRenameLive("");
el.renameDialog.showModal();
el.renameInput.focus();
el.renameInput.select();
}

function closeRename(options) {
var restore = !options || options.restoreFocus !== false;
var wasOpen = Boolean(el.renameDialog && el.renameDialog.open);
state.rename = null;
if (wasOpen) el.renameDialog.close();
if (!wasOpen && restore) {
if (state.inspector && el.renameBtn) el.renameBtn.focus({ preventScroll: true });
else if (el.canvas) el.canvas.focus({ preventScroll: true });
}
}

function renameStatusMessage(status, name) {
if (status === 400) return "That name was not accepted. Use 1 to 32 characters and no control characters.";
if (status === 405) return "The bridge does not accept renames yet. Update the server and try again.";
if (status === 409) return "Another agent is already named " + name + ". Pick a different name.";
if (status === 415) return "The bridge rejected the request format. Reload the page and try again.";
return "The name was not saved. Check the bridge connection, then try again.";
}

function finishRenameFailure(message) {
if (!state.rename) return;
setRenamePending(false);
setRenameLive("");
showRenameError(message);
if (el.renameInput) el.renameInput.focus();
}

function finishRenameSuccess(alias, agent, cleared) {
var name = alias || originalName(agent);
var message = cleared || !alias ? "Name reset to " + name : "Renamed to " + name;
state.rename = null;
setRenameLive("");
if (el.renameDialog.open) el.renameDialog.close();
toast(message, 3200);
}

function finishRenameVanished() {
state.rename = null;
setRenameLive("");
if (el.renameDialog.open) el.renameDialog.close();
closeInspector();
toast("Agent left the floor. Name not saved.", 3600);
}

function submitRename(clearAlias) {
if (!state.rename || state.rename.pending) return;
var hit = renameTarget();
if (!hit) {
finishRenameVanished();
return;
}
var raw = clearAlias ? "" : String(el.renameInput.value || "");
var name = clearAlias ? "" : raw.replace(/[\u0000-\u001f\u007f]/g, "").trim();
if (!clearAlias) {
if (!name) {
showRenameError("Enter a name.");
el.renameInput.focus();
return;
}
if (Array.from(name).length > 32) {
showRenameError("Use 32 characters or fewer.");
el.renameInput.focus();
return;
}
if (name === displayName(hit.agent)) {
closeRename();
return;
}
}
showRenameError("");
setRenamePending(true);
setRenameLive("Saving name.");
window.fetch("/api/rename", {
method: "POST",
headers: { "Content-Type": "application/json" },
credentials: "same-origin",
body: JSON.stringify({ agentId: String(hit.agent.id), name: name })
}).then(function (response) {
if (!response.ok) {
if (response.status === 404) {
finishRenameVanished();
return;
}
finishRenameFailure(renameStatusMessage(response.status, name));
return;
}
return response.json().then(function (body) {
if (!body || body.ok !== true) {
finishRenameFailure("The bridge sent an unreadable response. Try again.");
return;
}
var alias = typeof body.alias === "string" && body.alias ? body.alias : null;
finishRenameSuccess(alias, hit.agent, clearAlias);
}, function () {
finishRenameFailure("The bridge sent an unreadable response. Try again.");
});
}, function () {
finishRenameFailure(navigator.onLine ?
"The name was not saved. Check the bridge connection, then try again." :
"You are offline. The name was not saved. Reconnect, then try again.");
});
}

function onGripDown(event) {
if (!mobileQuery.matches || !state.inspector) return;
if (event.pointerType === "mouse" && event.button !== 0) return;
state.drag = { id: event.pointerId, startY: event.clientY, dy: 0 };
el.inspector.classList.add("is-dragging");
try {
el.grip.setPointerCapture(event.pointerId);
} catch (err) {
/* Pointer capture is a convenience; drag still tracks without it. */
}
event.preventDefault();
}

function onGripMove(event) {
if (!state.drag || event.pointerId !== state.drag.id) return;
var dy = Math.max(0, event.clientY - state.drag.startY);
state.drag.dy = dy;
el.inspector.style.transform = "translateY(" + dy + "px)";
event.preventDefault();
}

function onGripEnd(event) {
if (!state.drag || event.pointerId !== state.drag.id) return;
var dy = state.drag.dy;
state.drag = null;
el.inspector.classList.remove("is-dragging");
try {
el.grip.releasePointerCapture(event.pointerId);
} catch (err) {
/* No capture to release. */
}
if (dy > 70) {
closeInspector();
window.requestAnimationFrame(function () {
el.inspector.style.transform = "";
});
} else {
el.inspector.style.transform = "";
}
}

function bindEvents() {
el.fitBtn.addEventListener("click", function () {
if (state.engine && typeof state.engine.fitAll === "function") state.engine.fitAll();
});

if (el.themeBtn) {
el.themeBtn.addEventListener("click", openThemeDialog);
}

if (el.themeDialog) {
el.themeDialog.addEventListener("cancel", function (event) {
if (state.theme.loading) event.preventDefault();
});
el.themeDialog.addEventListener("click", function (event) {
if (event.target !== el.themeDialog) return;
closeThemeDialog();
});
el.themeDialog.addEventListener("close", themeDialogClosed);
}

if (el.themeClose) {
el.themeClose.addEventListener("click", closeThemeDialog);
}

el.closeBtn.addEventListener("click", function () {
closeInspector();
});

el.centerBtn.addEventListener("click", function () {
if (!state.inspector) return;
focusAgent(state.inspector.agentId);
});

el.copyBtn.addEventListener("click", function () {
if (!state.inspector) return;
var command = el.copyBtn.getAttribute("data-command") || el.copyCommand.textContent;
doCopy(command, el.copyBtn, el.copyLabel, el.copyCommand);
});

el.emptyCopyBtn.addEventListener("click", function () {
var command = el.emptyCommand.textContent;
doCopy(command, el.emptyCopyBtn, el.emptyCopyBtn, el.emptyCommand);
});

el.retryBtn.addEventListener("click", retry);

el.renameBtn.addEventListener("click", openRename);

el.renameForm.addEventListener("submit", function (event) {
event.preventDefault();
submitRename(false);
});

el.renameCancel.addEventListener("click", function () {
closeRename();
});

el.renameReset.addEventListener("click", function () {
submitRename(true);
});

el.renameInput.addEventListener("input", function () {
if (el.renameInput.getAttribute("aria-invalid") === "true") showRenameError("");
});

el.renameDialog.addEventListener("click", function (event) {
if (event.target !== el.renameDialog) return;
if (state.rename && state.rename.pending) return;
closeRename();
});

el.renameDialog.addEventListener("cancel", function (event) {
if (state.rename && state.rename.pending) {
event.preventDefault();
return;
}
state.rename = null;
});

el.renameDialog.addEventListener("close", function () {
state.rename = null;
if (el.renameInput) {
el.renameInput.value = "";
el.renameInput.disabled = false;
}
if (el.renameForm) el.renameForm.setAttribute("aria-busy", "false");
setText(el.renameSave, "Save");
el.renameReset.disabled = true;
showRenameError("");
var active = doc.activeElement;
var inside = active && el.renameDialog.contains(active);
if (!active || active === doc.body || inside) {
if (state.inspector && el.renameBtn) el.renameBtn.focus({ preventScroll: true });
else if (el.canvas) el.canvas.focus({ preventScroll: true });
}
});

doc.addEventListener("keydown", function (event) {
if (event.key === "Escape" && el.renameDialog.open) return;
if (event.key === "Escape" && state.inspector) {
event.preventDefault();
closeInspector();
return;
}
if ((event.key === "r" || event.key === "R") &&
!event.ctrlKey && !event.metaKey && !event.altKey &&
!event.repeat && state.inspector && !el.renameDialog.open &&
!isTypingTarget(event.target)) {
event.preventDefault();
openRename();
}
});

el.grip.addEventListener("pointerdown", onGripDown);
el.grip.addEventListener("pointermove", onGripMove);
el.grip.addEventListener("pointerup", onGripEnd);
el.grip.addEventListener("pointercancel", onGripEnd);

window.addEventListener("online", function () {
if (!state.ws || state.status === "offline") {
state.attempt = 0;
connect(true);
}
});

window.addEventListener("offline", function () {
clearReconnect();
var socket = state.ws;
state.ws = null;
if (socket) {
try {
socket.close();
} catch (err) {
state.ws = null;
}
}
setConnection("offline");
bridgeError("This device is offline. The office reconnects when the network returns.");
});

doc.addEventListener("visibilitychange", function () {
if (doc.hidden) return;
refreshRelativeTime();
if (state.status === "live") send({ type: "PING" });
});

motionQuery.addEventListener("change", function () {
if (state.engine && typeof state.engine.setReducedMotion === "function") {
state.engine.setReducedMotion(motionQuery.matches);
}
});
}

function startTimers() {
window.setInterval(function () {
refreshRelativeTime();
}, 10000);

window.setInterval(function () {
if (state.status !== "live" || !state.lastMessageAt) return;
if (Date.now() - state.lastMessageAt > 25000) forceReconnect();
}, 5000);
}

function start() {
initEngine();
updateCounts();
updateControls();
setConnection("connecting");
bindEvents();
startTheme();
startTimers();
connect(false);
}

start();
})();
