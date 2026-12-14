import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";

const root = process.cwd();
const dir = mkdtempSync(path.join(tmpdir(), "startbox-smoke-"));
const token = "smoke-token";
const port = 8123;
const successPort = 8125;
const mockPort = 8124;
const base = `http://127.0.0.1:${port}`;
const successBase = `http://127.0.0.1:${successPort}`;

const children = new Set();

function startApi({ port: apiPort, dbPath, env }) {
  const child = spawn("pnpm", ["--filter", "@workspace/api-server", "run", "start"], {
    cwd: root,
    env: {
      ...process.env,
      SQLITE_DB_PATH: dbPath,
      PORT: String(apiPort),
      API_ACCESS_TOKEN: token,
      AI_PROVIDER: "groq",
      NODE_ENV: "production",
      ...env,
    },
    stdio: ["ignore", "pipe", "pipe"],
    detached: true,
  });

  let output = "";
  child.stdout.on("data", (chunk) => { output += chunk.toString(); });
  child.stderr.on("data", (chunk) => { output += chunk.toString(); });
  children.add(child);

  return {
    child,
    output: () => output,
  };
}

async function waitForHealth(apiBase, readOutput) {
  for (let i = 0; i < 120; i++) {
    try {
      const response = await fetch(`${apiBase}/api/healthz`);
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Server did not become healthy:\n${readOutput()}`);
}

function stopChild(child) {
  try {
    process.kill(-child.pid, "SIGTERM");
  } catch {}
}

async function stopChildren() {
  for (const child of children) stopChild(child);

  await Promise.all(
    [...children].map(
      (child) =>
        new Promise((resolve) => {
          const timer = setTimeout(() => {
            try {
              process.kill(-child.pid, "SIGKILL");
            } catch {}
            resolve();
          }, 2000);
          child.once("exit", () => {
            clearTimeout(timer);
            resolve();
          });
        }),
    ),
  );
}

const mockRequests = [];
let mockStarted = false;
const mockServer = createServer((req, res) => {
  if (req.method !== "POST" || req.url !== "/openai/v1/chat/completions") {
    res.writeHead(404);
    res.end();
    return;
  }

  mockRequests.push(req.headers.authorization);
  req.resume();

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });

  const card = {
    id: "market-logistics",
    title: "Market logistics shape resilience",
    lens: "Ubuntu",
    finding: "Shared transport and storage practices reduce disruption across the market network.",
    action: "Coordinate a shared logistics plan across vendors and local institutions.",
    tension: "Collective coordination can slow decisions for time-sensitive traders.",
  };

  for (const delta of ["[", JSON.stringify(card), "]"]) {
    res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: delta } }] })}\n\n`);
  }
  res.write(
    `data: ${JSON.stringify({
      choices: [],
      usage: { prompt_tokens: 100, completion_tokens: 50, total_tokens: 150 },
    })}\n\n`,
  );
  res.write("data: [DONE]\n\n");
  res.end();
});

try {
  await new Promise((resolve, reject) => {
    const onError = (err) => {
      mockServer.off("listening", onListening);
      reject(err);
    };
    const onListening = () => {
      mockServer.off("error", onError);
      mockStarted = true;
      resolve();
    };
    mockServer.once("error", onError);
    mockServer.once("listening", onListening);
    mockServer.listen(mockPort, "127.0.0.1");
  });

  const primary = startApi({
    port,
    dbPath: path.join(dir, "smoke.db"),
    env: { GROQ_API_KEY: "" },
  });

  await waitForHealth(base, primary.output);

  const health = await fetch(`${base}/api/healthz`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: "ok" });

  const unauthorized = await fetch(`${base}/api/session/new`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  assert.equal(unauthorized.status, 401);

  const authorized = await fetch(`${base}/api/session/new`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: "{}",
  });
  assert.equal(authorized.status, 200);
  const session = await authorized.json();
  assert.ok(session.id);

  const docPut = await fetch(`${base}/api/session/${session.id}/documents/smoke-doc`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      name: "smoke.txt",
      mimeType: "text/plain",
      size: 5,
      wordCount: 1,
      charCount: 5,
      content: "hello",
      isText: true,
    }),
  });
  assert.equal(docPut.status, 200);

  const docDelete = await fetch(`${base}/api/session/${session.id}/documents/smoke-doc`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(docDelete.status, 200);

  const docList = await fetch(`${base}/api/session/${session.id}/documents`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(docList.status, 200);
  assert.deepEqual(await docList.json(), []);

  const invalidSynthesis = await fetch(`${base}/api/synthesize`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({}),
  });
  assert.equal(invalidSynthesis.status, 400);

  const aiConfigured = await fetch(`${base}/api/synthesize`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ content: "hello", frameworks: ["Ubuntu"] }),
  });
  assert.equal(aiConfigured.status, 200);
  const aiBody = await aiConfigured.text();
  assert.match(aiBody, /ai_not_configured/);

  const keyRejected = await fetch(`${base}/api/scrape`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ url: "https://example.com", apiKey: "secret" }),
  });
  assert.equal(keyRejected.status, 400);

  const unknown = await fetch(`${base}/api/nope`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(unknown.status, 404);

  const inventory = await fetch(`${base}/api/inventory`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(inventory.status, 200);
  assert.deepEqual(await inventory.json(), []);

  const success = startApi({
    port: successPort,
    dbPath: path.join(dir, "smoke-ai.db"),
    env: {
      GROQ_API_KEY: "smoke-groq-key",
      GROQ_BASE_URL: `http://127.0.0.1:${mockPort}/openai/v1`,
    },
  });

  await waitForHealth(successBase, success.output);

  const statusResponse = await fetch(`${successBase}/api/ai/status`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(statusResponse.status, 200);
  const status = await statusResponse.json();
  assert.equal(status.provider, "groq");
  assert.equal(status.fallbackEnabled, false);
  assert.equal(
    status.providers.find((provider) => provider.provider === "groq")?.configured,
    true,
  );
  assert.doesNotMatch(JSON.stringify(status), /smoke-groq-key/);

  const synthesis = await fetch(`${successBase}/api/synthesize`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ content: "market logistics", frameworks: ["Ubuntu"] }),
  });
  assert.equal(synthesis.status, 200);
  const synthesisBody = await synthesis.text();
  assert.match(synthesisBody, /"done":true/);
  assert.match(synthesisBody, /Market logistics shape resilience/);
  assert.equal(mockRequests.length, 1);
  assert.equal(mockRequests[0], "Bearer smoke-groq-key");

  console.log("smoke tests passed");
} finally {
  await stopChildren();

  if (mockStarted) {
    mockServer.closeAllConnections();
    await new Promise((resolve) => mockServer.close(() => resolve()));
  }

  rmSync(dir, { recursive: true, force: true });
}
