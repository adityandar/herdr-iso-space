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

var el = {
canvas: doc.getElementById("office"),
conn: doc.getElementById("conn"),
connLabel: doc.getElementById("conn-label"),
serverMeta: doc.getElementById("server-meta"),
statRooms: doc.getElementById("stat-rooms"),
countWorking: doc.getElementById("count-working"),
countBlocked: doc.getElementById("count-blocked"),
countIdle: doc.getElementById("count-idle"),
fitBtn: doc.getElementById("fit-btn"),
inspector: doc.getElementById("inspector"),
closeBtn: doc.getElementById("inspector-close"),
wsName: doc.getElementById("inspector-ws-name"),
wsPath: doc.getElementById("inspector-ws-path"),
agentName: doc.getElementById("inspector-agent"),
status: doc.getElementById("inspector-status"),
statusLabel: doc.getElementById("inspector-status-label"),
role: doc.getElementById("inspector-role"),
agentId: doc.getElementById("inspector-id"),
machineWrap: doc.getElementById("inspector-machine-wrap"),
machine: doc.getElementById("inspector-machine"),
task: doc.getElementById("inspector-task"),
last: doc.getElementById("inspector-last"),
turn: doc.getElementById("inspector-turn"),
progressWrap: doc.getElementById("inspector-progress-wrap"),
progressTrack: doc.getElementById("inspector-progress-track"),
progressBar: doc.getElementById("inspector-progress-bar"),
progressLabel: doc.getElementById("inspector-progress-label"),
copyBtn: doc.getElementById("copy-btn"),
copyLabel: doc.getElementById("copy-label"),
copyCommand: doc.getElementById("copy-command"),
centerBtn: doc.getElementById("center-btn"),
grip: doc.getElementById("sheet-grip"),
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
drag: null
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
var created = factory.create(el.canvas, {
onSelect: handleHit,
reducedMotion: motionQuery.matches
});
if (!created || typeof created.setState !== "function" || typeof created.fitAll !== "function") {
throw new Error("IsoSpace.create returned an incomplete engine");
}
state.engine = created;
state.engineError = null;
if (typeof state.engine.setState === "function") state.engine.setState(state.workspaces);
if (typeof state.engine.setReducedMotion === "function") state.engine.setReducedMotion(motionQuery.matches);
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
var counts = { working: 0, blocked: 0, idle: 0, total: 0 };
state.workspaces.forEach(function (ws) {
if (!ws || !Array.isArray(ws.agents)) return;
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
setText(el.statRooms, state.workspaces.length);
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
return asString(agent.name, "Agent " + agent.id) + ", " +
asString(agent.role, "Agent") + ", " + statusLabels[status] + ", in " +
asString(workspace.name, "workspace");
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

function renderInspector(agent, workspace) {
var status = statusOf(agent.status);
setText(el.wsName, asString(workspace.name, "Untitled workspace"));
setText(el.wsPath, asString(workspace.path, "No path reported"));
el.wsPath.title = asString(workspace.path, "");
setText(el.agentName, asString(agent.name, "Agent " + agent.id));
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

setText(el.task, asString(agent.currentTask, "No task reported."));

var lastMs = asNumber(agent.lastActiveMs, 0);
setText(el.last, formatRelative(lastMs, asString(agent.lastActive, "unknown")));
if (lastMs > 0) {
el.last.title = new Date(lastMs).toLocaleString();
} else {
el.last.removeAttribute("title");
}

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
closeInspector({ restoreFocus: false });
return;
}
renderInspector(hit.agent, hit.workspace);
}

function refreshRelativeTime() {
if (!state.inspector) return;
var hit = findAgent(state.inspector.agentId, state.inspector.workspaceId);
if (!hit) return;
setText(el.last, formatRelative(hit.agent.lastActiveMs, asString(hit.agent.lastActive, "unknown")));
}

function focusOffset() {
return mobileQuery.matches ? -Math.round(window.innerHeight * 0.25) : 0;
}

function focusAgent(id) {
if (!state.engine || typeof state.engine.focusAgent !== "function") return;
state.engine.focusAgent(String(id), focusOffset());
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

doc.addEventListener("keydown", function (event) {
if (event.key === "Escape" && state.inspector) {
event.preventDefault();
closeInspector();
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
startTimers();
connect(false);
}

start();
})();
