import * as http from "node:http";
import * as https from "node:https";
import { isIP, type LookupFunction } from "node:net";
import { SsrfError, policy, validatePublicUrl, type ValidatedTarget } from "./ssrf-policy.js";
import { logger } from "./logger.js";

export { SsrfError } from "./ssrf-policy.js";

export interface SafeFetchOptions {
  timeoutMs?: number;
  maxBytes?: number;
  authToken?: string;
}

export interface SafeResponse {
  ok: boolean;
  status: number;
  headers: Record<string, string>; // lowercased keys
  buffer: Buffer;
  text: string;
  url: string; // final URL after redirects
  location?: string; // final redirect target URL
}

// ── Global outbound concurrency limit ─────────────────────────────────────────
// The scraper fans out ~20 derived requests per page. Without a shared bound,
// N concurrent users multiply that into unbounded sockets/file descriptors.

const maxConcurrent = (() => {
  const raw = process.env.SCRAPE_MAX_CONCURRENCY;
  const n = raw ? Number(raw) : 16;
  return Number.isInteger(n) && n >= 1 && n <= 128 ? n : 16;
})();

const maxQueueSize = 128;

let active = 0;
const waiters: Array<() => void> = [];
let queued = 0;

async function acquire(): Promise<void> {
  if (active < maxConcurrent) {
    active++;
    return;
  }
  if (queued >= maxQueueSize) {
    throw new SsrfError("network_failure", "Too many concurrent scrapes");
  }
  queued++;
  await new Promise<void>((resolve) => waiters.push(resolve));
  queued--;
}

function release(): void {
  const next = waiters.shift();
  if (next) next(); // hand the slot over; active count stays the same
  else active--;
}

async function withPermit<T>(fn: () => Promise<T>): Promise<T> {
  await acquire();
  try {
    return await fn();
  } finally {
    release();
  }
}

/**
 * Connect to the validated IP instead of re-resolving the hostname.
 * This is the DNS-rebinding defense: even if DNS flips between validation and
 * connect, the socket still goes to the approved address.
 */
function pinnedLookup(address: string, family: 4 | 6): LookupFunction {
  return ((_hostname: string, options: unknown, callback: unknown) => {
    const cb = (typeof options === "function" ? options : callback) as (
      err: NodeJS.ErrnoException | null,
      address: string | Array<{ address: string; family: number }>,
      family?: number,
    ) => void;
    const wantsAll =
      typeof options === "object" &&
      options !== null &&
      (options as { all?: boolean }).all === true;
    if (wantsAll) cb(null, [{ address, family }]);
    else cb(null, address, family);
  }) as LookupFunction;
}

interface RawResponse {
  status: number;
  headers: Record<string, string>;
  buffer: Buffer;
  location?: string;
}

function mapError(err: Error): SsrfError {
  if (err instanceof SsrfError) return err;
  if (err.name === "TimeoutError" || err.name === "AbortError") {
    return new SsrfError("timeout", "Request timed out");
  }
  return new SsrfError("network_failure", "Network request failed");
}

async function requestOnce(
  target: ValidatedTarget,
  opts: { timeoutMs: number; maxBytes: number; authToken?: string },
): Promise<RawResponse> {
  const isHttps = target.protocol === "https:";
  const requestFn = (isHttps ? https.request : http.request) as typeof https.request;

  const headers: Record<string, string> = {
    "User-Agent": "Mozilla/5.0 (compatible; STARTbox/1.0; +https://startbox.app)",
    Accept:
      "text/html,application/xhtml+xml,application/xml,application/json,text/plain;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
    // Never request compressed responses: byte caps must reflect the real body.
    "Accept-Encoding": "identity",
    Connection: "close",
  };

  // Credentials are rebuilt per hop and only granted to configured hosts,
  // so a cross-hop redirect can never inherit the Authorization header.
  // Never send credentials over plain HTTP.
  if (
    opts.authToken &&
    target.protocol === "https:" &&
    policy.credentialHosts.has(target.hostname)
  ) {
    headers.Authorization = `Bearer ${opts.authToken}`;
  }

  const requestOptions: https.RequestOptions & { autoSelectFamily?: boolean } = {
    hostname: target.hostname,
    port: target.port,
    method: "GET",
    path: new URL(target.url).pathname + new URL(target.url).search,
    headers,
    lookup: pinnedLookup(target.address, target.family),
    agent: false, // socket reuse would bypass the pinned lookup
    family: target.family,
    autoSelectFamily: false, // no Happy Eyeballs falling back to other addresses
    signal: AbortSignal.timeout(opts.timeoutMs),
  };
  if (isHttps) {
    requestOptions.servername = isIP(target.hostname) ? undefined : target.hostname;
  }

  // Socket-level timeout as a backstop for protocol switches or stalled connections.
  return new Promise<RawResponse>((resolve, reject) => {
    const req = requestFn(requestOptions, (res) => {
      const status = res.statusCode ?? 0;
      const responseHeaders: Record<string, string> = {};
      for (const [key, value] of Object.entries(res.headers)) {
        if (value === undefined) continue;
        responseHeaders[key.toLowerCase()] = Array.isArray(value)
          ? value.join(", ")
          : value;
      }

      const declaredLength = Number(responseHeaders["content-length"]);
      if (Number.isFinite(declaredLength) && declaredLength > opts.maxBytes) {
        res.destroy();
        reject(new SsrfError("response_too_large", "Response too large"));
        return;
      }

      const encoding = responseHeaders["content-encoding"]?.toLowerCase();
      if (encoding && encoding !== "identity") {
        res.destroy();
        reject(new SsrfError("unsupported_encoding", "Unsupported content encoding"));
        return;
      }

      const chunks: Buffer[] = [];
      let total = 0;
      res.on("data", (chunk: Buffer) => {
        // For redirect responses, we only need the Location header, not the body.
        if (status >= 300 && status < 400) return;
        total += chunk.length;
        if (total > opts.maxBytes) {
          res.destroy();
          reject(new SsrfError("response_too_large", "Response too large"));
          return;
        }
        chunks.push(chunk);
      });
      res.on("end", () => {
        // For redirect responses, resolve immediately without waiting for body.
        if (status >= 300 && status < 400) {
          resolve({
            status,
            headers: responseHeaders,
            buffer: Buffer.alloc(0),
            location: responseHeaders.location,
          });
          return;
        }
        resolve({
          status,
          headers: responseHeaders,
          buffer: Buffer.concat(chunks, total),
          location: responseHeaders.location,
        });
      });
      res.on("aborted", () => reject(new SsrfError("timeout", "Response aborted")));
      res.on("error", (err) => reject(mapError(err)));
    });

    req.on("error", (err) => reject(mapError(err)));
    req.setTimeout(opts.timeoutMs, () => {
      req.destroy(new Error("Request timed out"));
    });
    req.end();
  });
}

export async function safeFetch(
  rawUrl: string,
  opts: SafeFetchOptions = {},
): Promise<SafeResponse> {
  const timeoutMs = Math.min(60000, Math.max(1, Math.floor(opts.timeoutMs ?? 8000)));
  const maxBytes = Math.max(1, Math.floor(opts.maxBytes ?? 2 * 1024 * 1024));
  const startTime = Date.now();

  const budget = { timeoutMs, maxBytes, authToken: opts.authToken };

  let current = rawUrl;

  // Each hop is a fresh destination: full validation runs again.
  const remainingTimeoutMs = () => Math.max(0, timeoutMs - (Date.now() - startTime));

  for (let hop = 0; hop <= policy.maxRedirects; hop++) {
    const target = await validatePublicUrl(current);
    const response = await withPermit(() =>
      requestOnce(target, { ...budget, timeoutMs: remainingTimeoutMs() })
    );

    if (response.status >= 300 && response.status < 400 && response.location) {
      if (hop === policy.maxRedirects) {
        throw new SsrfError("too_many_redirects", "Too many redirects");
      }
      let next: string;
      try {
        next = new URL(response.location, target.url).href;
      } catch {
        throw new SsrfError("invalid_redirect", "Invalid redirect target");
      }
      current = next;
      continue;
    }

    return {
      status: response.status,
      headers: response.headers,
      buffer: response.buffer,
      text: response.buffer.toString("utf8"),
      url: target.url,
      location: response.location,
      ok: response.status >= 200 && response.status < 300,
    };
  }

  throw new SsrfError("too_many_redirects", "Too many redirects");
}

export async function safeFetchOrNull(
  url: string,
  opts: SafeFetchOptions = {},
): Promise<SafeResponse | null> {
  try {
    return await safeFetch(url, opts);
  } catch (err) {
    if (err instanceof SsrfError) {
      logger.warn({ code: err.code }, "[safe-fetch] request blocked");
    } else {
      logger.error({ err }, "[safe-fetch] unexpected failure");
    }
    return null;
  }
}