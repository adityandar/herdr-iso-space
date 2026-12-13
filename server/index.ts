import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { WebSocket, WebSocketServer, type RawData } from "ws";

import { HerdrAdapter } from "./herdr-adapter.js";
import type {
  Heartbeat,
  ServerInfo,
  StateUpdate,
  Workspace,
} from "./types.js";

const DEFAULT_HOST = "0.0.0.0";
const DEFAULT_PORT = 7420;
const PUBLIC_DIR = fileURLToPath(new URL("../public/", import.meta.url));
const HEARTBEAT_INTERVAL_MS = 10_000;
const PING_INTERVAL_MS = 30_000;

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".webp": "image/webp",
  ".json": "application/json; charset=utf-8",
  ".woff2": "font/woff2",
};

interface CliOptions {
  mock: boolean;
  port: number;
  host: string;
  help: boolean;
}

interface ClientState {
  alive: boolean;
}

const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function parsePort(value: string): number | null {
  if (!/^\d+$/.test(value)) return null;
  const port = Number(value);
  return port >= 1 && port <= 65535 ? port : null;
}

function readFlagValue(args: string[], index: number): string | null {
  const next = args[index + 1];
  if (next === undefined || next.startsWith("--")) return null;
  return next || null;
}

function parseArgs(args: string[]): CliOptions | { error: string } {
  let mock = false;
  let help = false;
  let portValue: string | null = null;
  let hostValue: string | null = null;

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (!arg) continue;
    if (arg === "--mock") {
      mock = true;
      continue;
    }
    if (arg === "--help" || arg === "-h") {
      help = true;
      continue;
    }
    if (arg === "--port") {
      const value = readFlagValue(args, index);
      if (value === null) return { error: "--port requires a value" };
      portValue = value;
      index += 1;
      continue;
    }
    if (arg.startsWith("--port=")) {
      portValue = arg.slice("--port=".length);
      continue;
    }
    if (arg === "--host") {
      const value = readFlagValue(args, index);
      if (value === null) return { error: "--host requires a value" };
      hostValue = value;
      index += 1;
      continue;
    }
    if (arg.startsWith("--host=")) {
      hostValue = arg.slice("--host=".length);
      continue;
    }
  }

  const portText = portValue ?? process.env.PORT ?? String(DEFAULT_PORT);
  const host = hostValue ?? process.env.HOST ?? DEFAULT_HOST;
  const port = parsePort(portText);
  if (port === null) return { error: `invalid port: ${portText}` };
  if (!host.trim()) return { error: "host cannot be empty" };

  return { mock, port, host: host.trim(), help };
}

function helpText(): string {
  return [
    "herdr-space: isometric office for Herdr Core agents",
    "",
    "Usage: node dist/index.js [options]",
    "",
    "Options:",
    "  --mock           run the local simulator instead of reading hc",
    "  --port <n>       HTTP and WebSocket port (default 7420)",
    "  --host <h>       bind address (default 0.0.0.0)",
    "  --help           show this help",
    "",
    "Environment: HOST, PORT, HC_BIN",
  ].join("\n");
}

function sendText(
  response: ServerResponse,
  status: number,
  body: string,
  extraHeaders: Record<string, string> = {},
): void {
  const payload = `${body}\n`;
  response.writeHead(status, {
    "Content-Type": "text/plain; charset=utf-8",
    "Content-Length": String(Buffer.byteLength(payload)),
    "Cache-Control": "no-cache",
    ...SECURITY_HEADERS,
    ...extraHeaders,
  });
  response.end(payload);
}

function sendJson(
  response: ServerResponse,
  status: number,
  payload: unknown,
): void {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": String(Buffer.byteLength(body)),
    "Cache-Control": "no-store",
    ...SECURITY_HEADERS,
  });
  response.end(body);
}

async function servePublicFile(
  response: ServerResponse,
  pathname: string,
  headOnly: boolean,
): Promise<void> {
  const relative = pathname.replace(/^\/+/, "");
  if (!relative) {
    sendText(response, 404, "Not found");
    return;
  }
  const root = path.resolve(PUBLIC_DIR);
  const target = path.resolve(root, relative);
  if (target !== root && !target.startsWith(`${root}${path.sep}`)) {
    sendText(response, 403, "Forbidden");
    return;
  }

  let fileStat;
  try {
    fileStat = await stat(target);
  } catch {
    sendText(response, 404, "Not found");
    return;
  }
  if (!fileStat.isFile()) {
    sendText(response, 404, "Not found");
    return;
  }

  const extension = path.extname(target).toLowerCase();
  response.writeHead(200, {
    "Content-Type": MIME_TYPES[extension] ?? "application/octet-stream",
    "Content-Length": String(fileStat.size),
    "Cache-Control": "no-cache",
    ...SECURITY_HEADERS,
  });
  if (headOnly) {
    response.end();
    return;
  }
  const stream = createReadStream(target);
  stream.on("error", () => {
    response.destroy();
  });
  stream.pipe(response);
}

function totalAgents(workspaces: Workspace[]): number {
  let total = 0;
  for (const workspace of workspaces) total += workspace.agents.length;
  return total;
}

async function main(): Promise<void> {
  const parsed = parseArgs(process.argv.slice(2));
  if ("error" in parsed) {
    console.error(`herdr-space: ${parsed.error}`);
    console.error("Run with --help for usage.");
    process.exitCode = 1;
    return;
  }
  if (parsed.help) {
    console.log(helpText());
    return;
  }

  const clients = new Map<WebSocket, ClientState>();
  let latestState: StateUpdate | null = null;
  let latestPayload = "";
  let lastWorkspacesJson = "";
  let shuttingDown = false;
  let listenFailed = false;

  const failServer = (error: NodeJS.ErrnoException): void => {
    if (shuttingDown || listenFailed) return;
    listenFailed = true;
    if (error.code === "EADDRINUSE") {
      console.error(
        `herdr-space: port ${parsed.port} on ${parsed.host} is already in use`,
      );
    } else {
      console.error(`herdr-space: server error: ${errorMessage(error)}`);
    }
    process.exit(1);
  };

  const emptyState = (info: ServerInfo): StateUpdate => ({
    type: "STATE_UPDATE",
    timestamp: Date.now(),
    server: info,
    workspaces: [],
  });

  const adapter = new HerdrAdapter({
    mock: parsed.mock,
    onLog: (message) => console.log(`[hc] ${message}`),
    onSnapshot: (snapshot) => {
      const state: StateUpdate = {
        type: "STATE_UPDATE",
        timestamp: Date.now(),
        server: snapshot.server,
        workspaces: snapshot.workspaces,
      };
      latestState = state;
      latestPayload = JSON.stringify(state);
      const workspacesJson = JSON.stringify(snapshot.workspaces);
      if (workspacesJson !== lastWorkspacesJson) {
        lastWorkspacesJson = workspacesJson;
        for (const [client] of clients) {
          if (client.readyState === WebSocket.OPEN) {
            client.send(latestPayload, (error) => {
              if (error) client.terminate();
            });
          }
        }
      }
    },
  });

  await adapter.start();

  const server = createServer((request, response) => {
    void handleRequest(request, response).catch((error) => {
      console.error(`herdr-space: request failed: ${errorMessage(error)}`);
      if (!response.headersSent) {
        sendText(response, 500, "Internal server error");
      } else {
        response.destroy();
      }
    });
  });
  server.on("error", failServer);

  async function handleRequest(
    request: IncomingMessage,
    response: ServerResponse,
  ): Promise<void> {
    const method = request.method ?? "GET";
    if (method !== "GET" && method !== "HEAD") {
      sendText(response, 405, "Method not allowed", { Allow: "GET, HEAD" });
      return;
    }
    const headOnly = method === "HEAD";

    let pathname: string;
    try {
      pathname = new URL(request.url ?? "/", "http://localhost").pathname;
    } catch {
      sendText(response, 400, "Bad request");
      return;
    }

    if (pathname === "/health") {
      const info = adapter.getServerInfo();
      const workspaces = latestState?.workspaces ?? [];
      const payload = {
        ok: true,
        mode: info.mode,
        uptime: info.uptime,
        workspaces: workspaces.length,
        agents: totalAgents(workspaces),
        clients: clients.size,
      };
      if (headOnly) {
        response.writeHead(200, {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          ...SECURITY_HEADERS,
        });
        response.end();
        return;
      }
      sendJson(response, 200, payload);
      return;
    }

    if (pathname === "/favicon.ico") {
      response.writeHead(204, {
        "Cache-Control": "no-cache",
        ...SECURITY_HEADERS,
      });
      response.end();
      return;
    }

    let decoded: string;
    try {
      decoded = decodeURIComponent(pathname);
    } catch {
      sendText(response, 400, "Bad request");
      return;
    }
    if (decoded.includes("\0")) {
      sendText(response, 400, "Bad request");
      return;
    }
    const lookup =
      decoded === "/" || decoded === "/index.html"
        ? "/index.html"
        : decoded === "/features" || decoded === "/features/"
          ? "/features/index.html"
          : decoded;
    await servePublicFile(response, lookup, headOnly);
  }

  const wss = new WebSocketServer({
    server,
    path: "/ws",
    perMessageDeflate: false,
    maxPayload: 4096,
  });
  wss.on("error", failServer);

  const heartbeatMessage = (): Heartbeat => ({
    type: "HEARTBEAT",
    timestamp: Date.now(),
    server: adapter.getServerInfo(),
  });

  const sendHeartbeat = (client: WebSocket): void => {
    if (client.readyState !== WebSocket.OPEN) return;
    client.send(JSON.stringify(heartbeatMessage()), (error) => {
      if (error) client.terminate();
    });
  };

  const sendLatest = (client: WebSocket): void => {
    if (client.readyState !== WebSocket.OPEN) return;
    const payload = latestPayload || JSON.stringify(emptyState(adapter.getServerInfo()));
    client.send(payload, (error) => {
      if (error) client.terminate();
    });
  };

  wss.on("connection", (client) => {
    clients.set(client, { alive: true });

    client.on("pong", () => {
      const state = clients.get(client);
      if (state) state.alive = true;
    });

    client.on("message", (raw: RawData, isBinary: boolean) => {
      const state = clients.get(client);
      if (state) state.alive = true;
      if (isBinary) return;
      let parsedMessage: unknown;
      try {
        parsedMessage = JSON.parse(raw.toString()) as unknown;
      } catch {
        return;
      }
      if (!isRecord(parsedMessage)) return;
      if (parsedMessage.type === "PING") {
        sendHeartbeat(client);
      } else if (parsedMessage.type === "REFRESH") {
        sendLatest(client);
      }
    });

    client.on("close", () => {
      clients.delete(client);
    });
    client.on("error", () => {
      clients.delete(client);
    });

    sendLatest(client);
  });

  const heartbeatTimer = setInterval(() => {
    const payload = JSON.stringify(heartbeatMessage());
    for (const [client] of clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload, (error) => {
          if (error) client.terminate();
        });
      }
    }
  }, HEARTBEAT_INTERVAL_MS);

  const pingTimer = setInterval(() => {
    for (const [client, state] of clients) {
      if (!state.alive) {
        client.terminate();
        clients.delete(client);
        continue;
      }
      state.alive = false;
      try {
        client.ping();
      } catch {
        client.terminate();
      }
    }
  }, PING_INTERVAL_MS);

  server.listen(parsed.port, parsed.host, () => {
    const info = adapter.getServerInfo();
    console.log(
      `herdr-space listening on http://${parsed.host}:${parsed.port} (${info.mode})`,
    );
    console.log(
      info.mode === "mock"
        ? "source: mock simulator (4 workspaces, 9 agents)"
        : "source: hc events (live)",
    );
  });

  async function shutdown(signal: string): Promise<void> {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`herdr-space: shutting down (${signal})`);
    clearInterval(heartbeatTimer);
    clearInterval(pingTimer);

    for (const [client] of clients) {
      try {
        client.close(1001, "Server shutting down");
      } catch {
        client.terminate();
      }
    }
    const terminateTimer = setTimeout(() => {
      for (const [client] of clients) client.terminate();
    }, 500);
    terminateTimer.unref();

    await adapter.stop();

    await new Promise<void>((resolve) => {
      wss.close(() => resolve());
    });
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });

    const forceExit = setTimeout(() => process.exit(0), 1_000);
    forceExit.unref();
    process.exit(0);
  }

  process.on("SIGINT", () => {
    void shutdown("SIGINT");
  });
  process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
  });
  process.on("unhandledRejection", (reason) => {
    console.error(`herdr-space: unhandled rejection: ${errorMessage(reason)}`);
  });
}

main().catch((error) => {
  console.error(`herdr-space: fatal: ${errorMessage(error)}`);
  process.exit(1);
});
