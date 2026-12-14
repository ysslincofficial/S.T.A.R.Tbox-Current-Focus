import { isIP } from "node:net";
import type { LookupAddress } from "node:dns";
import { lookup } from "node:dns/promises";

export type SsrfCode =
  | "invalid_url"
  | "blocked_scheme"
  | "blocked_port"
  | "blocked_hostname"
  | "blocked_ip"
  | "credential_host_not_allowed"
  | "dns_failure"
  | "network_failure"
  | "too_many_redirects"
  | "response_too_large"
  | "unsupported_encoding"
  | "invalid_redirect"
  | "timeout";

export class SsrfError extends Error {
  readonly code: SsrfCode;

  constructor(code: SsrfCode, message: string) {
    super(message);
    this.name = "SsrfError";
    this.code = code;
  }
}

const isProd = process.env.NODE_ENV === "production";

function csv(name: string): string[] {
  return (process.env[name] ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length > 0);
}

function intEnv(name: string, fallback: number, min: number, max: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isInteger(n) && n >= min && n <= max ? n : fallback;
}

const configuredPorts = csv("SCRAPE_ALLOWED_PORTS")
  .map(Number)
  .filter((n) => Number.isInteger(n) && n >= 1 && n <= 65535);

/**
 * Capability grants for outbound requests. Everything not granted is denied.
 * `allowPrivateIps` is a local-development escape hatch only: the `!isProd`
 * guard means no environment variable can enable it in production.
 */
export const policy = {
  allowedPorts: configuredPorts.length > 0 ? new Set(configuredPorts) : new Set([80, 443]),
  allowedHosts: csv("SCRAPE_ALLOWED_HOSTS"),
  maxRedirects: intEnv("SCRAPE_MAX_REDIRECTS", 5, 0, 10),
  allowPrivateIps: !isProd && process.env.SSRF_ALLOW_PRIVATE_IPS === "true",
};

// ── IP classification ─────────────────────────────────────────────────────────

function v4ToInt(ip: string): number {
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    throw new Error("invalid IPv4");
  }
  return (((p[0] << 24) | (p[1] << 16) | (p[2] << 8) | p[3]) >>> 0);
}

function v4In(value: number, base: string, bits: number): boolean {
  const b = v4ToInt(base);
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  return (value & mask) === (b & mask);
}

function intToV4(n: number): string {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join(".");
}

function parseV6(input: string): bigint {
  let s = input.split("%")[0].toLowerCase();

  // Unwrap an embedded dotted-quad, e.g. ::ffff:192.168.1.1
  const tail = s.match(/(\d+\.\d+\.\d+\.\d+)$/);
  if (tail) {
    const q = tail[1].split(".").map(Number);
    if (q.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) throw new Error("invalid IPv6");
    const packed = (((q[0] << 24) | (q[1] << 16) | (q[2] << 8) | q[3]) >>> 0)
      .toString(16)
      .padStart(8, "0");
    s = s.slice(0, -tail[1].length) + packed.slice(0, 4) + ":" + packed.slice(4);
  }

  let groups: string[];
  if (s.includes("::")) {
    const parts = s.split("::");
    if (parts.length !== 2) throw new Error("invalid IPv6");
    const left = parts[0] ? parts[0].split(":") : [];
    const right = parts[1] ? parts[1].split(":") : [];
    const fill = 8 - left.length - right.length;
    if (fill < 1) throw new Error("invalid IPv6");
    groups = [...left, ...new Array<string>(fill).fill("0"), ...right];
  } else {
    groups = s.split(":");
  }

  if (groups.length !== 8 || groups.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) {
    throw new Error("invalid IPv6");
  }

  let value = 0n;
  for (const g of groups) value = (value << 16n) | BigInt(parseInt(g, 16));
  return value;
}

function v6In(value: bigint, base: string, bits: number): boolean {
  const b = parseV6(base);
  if (bits === 0) return true;
  const mask = ((1n << BigInt(bits)) - 1n) << BigInt(128 - bits);
  return (value & mask) === (b & mask);
}

interface Verdict {
  blocked: boolean;
  reason?: string;
}

/** Classify one IP against the fixed set of non-public address classes. */
function classify(ip: string): Verdict {
  const family = isIP(ip);

  if (family === 4) {
    const n = v4ToInt(ip);

    // Cloud metadata is never granted, not even in development.
    if (v4In(n, "169.254.169.254", 32)) {
      return { blocked: true, reason: "cloud metadata endpoint" };
    }

    const special =
      v4In(n, "0.0.0.0", 8) || // "this network"
      v4In(n, "10.0.0.0", 8) || // RFC 1918
      v4In(n, "100.64.0.0", 10) || // CGNAT (also carries Alibaba metadata)
      v4In(n, "127.0.0.0", 8) || // loopback
      v4In(n, "169.254.0.0", 16) || // link-local / IMDS
      v4In(n, "172.16.0.0", 12) || // RFC 1918
      v4In(n, "192.0.0.0", 24) || // IETF protocol assignments
      v4In(n, "192.0.2.0", 24) || // TEST-NET-1
      v4In(n, "192.168.0.0", 16) || // RFC 1918
      v4In(n, "198.18.0.0", 15) || // benchmarking
      v4In(n, "198.51.100.0", 24) || // TEST-NET-2
      v4In(n, "203.0.113.0", 24) || // TEST-NET-3
      v4In(n, "192.88.99.0", 24) || // 6to4 relay anycast
      v4In(n, "224.0.0.0", 4) || // multicast
      v4In(n, "240.0.0.0", 4); // reserved

    if (!special) return { blocked: false };

    const devAllowed =
      policy.allowPrivateIps &&
      !v4In(n, "169.254.0.0", 16) &&
      !v4In(n, "100.64.0.0", 10) &&
      !v4In(n, "0.0.0.0", 8) &&
      !v4In(n, "127.0.0.0", 8) &&
      !v4In(n, "10.0.0.0", 8) &&
      !v4In(n, "172.16.0.0", 12) &&
      !v4In(n, "192.168.0.0", 16) &&
      !v4In(n, "224.0.0.0", 4) &&
      !v4In(n, "240.0.0.0", 4);

    return devAllowed
      ? { blocked: false }
      : { blocked: true, reason: "private/special IPv4 range" };
  }

  if (family === 6) {
    let value: bigint;
    try {
      value = parseV6(ip);
    } catch {
      return { blocked: true, reason: "invalid IPv6" };
    }

    // Unwrap IPv4-encoded IPv6 forms so ::ffff:127.0.0.1 cannot slip through.
    let embedded: number | null = null;
    if ((value >> 32n) === 0xffffn) embedded = Number(value & 0xffffffffn); // IPv4-mapped
    else if (v6In(value, "::", 96)) embedded = Number(value & 0xffffffffn); // IPv4-compatible
    else if (v6In(value, "::ffff:0:0", 96)) embedded = Number(value & 0xffffffffn); // IPv4-translated
    else if (v6In(value, "64:ff9b::", 96)) embedded = Number(value & 0xffffffffn); // NAT64
    else if (v6In(value, "64:ff9b:1::", 48)) embedded = Number((value >> 48n) & 0xffffffffn); // SIIT
    else if (v6In(value, "2002::", 16)) embedded = Number((value >> 80n) & 0xffffffffn); // 6to4
    if (embedded !== null) return classify(intToV4(embedded));

    const alwaysBlocked =
      value === 0n ||
      v6In(value, "::1", 128) ||
      v6In(value, "100::", 64) ||
      v6In(value, "2001::", 23) ||
      v6In(value, "2002::", 16) ||
      v6In(value, "ff00::", 8) ||
      v6In(value, "fd00:ec0::", 48); // AWS IPv6 metadata
    if (alwaysBlocked) return { blocked: true, reason: "special IPv6 range" };

    const privateish = v6In(value, "fc00::", 7) || v6In(value, "fe80::", 10);
    if (privateish && !policy.allowPrivateIps) {
      return { blocked: true, reason: "private/link-local IPv6 range" };
    }
    return { blocked: false };
  }

  return { blocked: true, reason: "not an IP address" };
}

// ── URL validation / authorization ────────────────────────────────────────────

export function normalizeHost(host: string): string {
  let h = host.toLowerCase().trim();
  if (h.startsWith("[") && h.endsWith("]")) h = h.slice(1, -1);
  if (h.endsWith(".")) h = h.slice(0, -1);
  return h;
}

function forbiddenHostname(host: string): boolean {
  return (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host === "metadata" ||
    host === "metadata.google.internal" ||
    host === "metadata.goog" ||
    host === "instance-data" ||
    host.endsWith(".internal") ||
    host.endsWith(".local") ||
    host.endsWith(".home.arpa") ||
    host.endsWith(".test") ||
    host.endsWith(".invalid") ||
    host.endsWith(".example")
  );
}

function hostAllowed(host: string): boolean {
  if (policy.allowedHosts.length === 0) return true;
  return policy.allowedHosts.some((entry) => {
    const normalizedEntry = entry.startsWith(".") ? entry.slice(1) : entry;
    return host === normalizedEntry || host.endsWith("." + normalizedEntry);
  });
}

export interface ValidatedTarget {
  url: string; // normalized URL, also used as the base for relative redirects
  hostname: string;
  address: string; // the single IP that passed validation and will be pinned
  family: 4 | 6;
  port: number;
  protocol: "http:" | "https:";
}

export async function validatePublicUrl(raw: string): Promise<ValidatedTarget> {
  if (
    typeof raw !== "string" ||
    raw.trim().length === 0 ||
    raw.length > 2048 ||
    /[\u0000-\u001f\u007f]/.test(raw)
  ) {
    throw new SsrfError("invalid_url", "Invalid URL");
  }

  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw new SsrfError("invalid_url", "Invalid URL");
  }

  if (u.protocol !== "http:" && u.protocol !== "https:") {
    throw new SsrfError("blocked_scheme", "Only HTTP and HTTPS are allowed");
  }
  if (u.username || u.password) {
    throw new SsrfError("invalid_url", "Credentials in URL are not allowed");
  }

  const hostname = normalizeHost(u.hostname);
  if (!hostname || forbiddenHostname(hostname) || !hostAllowed(hostname)) {
    throw new SsrfError("blocked_hostname", "Hostname is not allowed");
  }

  const port = u.port ? Number(u.port) : u.protocol === "https:" ? 443 : 80;
  if (!Number.isInteger(port) || !policy.allowedPorts.has(port)) {
    throw new SsrfError("blocked_port", "Port is not allowed");
  }

  const literalFamily = isIP(hostname);
  let address: string;
  let family: 4 | 6;

  if (literalFamily === 4 || literalFamily === 6) {
    address = hostname;
    family = literalFamily;
  } else {
    let records: LookupAddress[];
    try {
      records = await lookup(hostname, { all: true, verbatim: true });
    } catch {
      throw new SsrfError("dns_failure", "DNS resolution failed");
    }
    if (records.length === 0) {
      throw new SsrfError("dns_failure", "DNS resolution failed");
    }

    // Fail closed: every resolved address must be public. Otherwise a
    // public/private record set could pass while the client picks the bad one.
    for (const record of records) {
      const verdict = classify(record.address);
      if (verdict.blocked) {
        throw new SsrfError("blocked_ip", `Resolved address blocked: ${verdict.reason}`);
      }
    }

    address = records[0].address;
    family = isIP(address) === 6 ? 6 : 4;
  }

  const verdict = classify(address);
  if (verdict.blocked) {
    throw new SsrfError("blocked_ip", `Address blocked: ${verdict.reason}`);
  }

  return {
    url: u.href,
    hostname,
    address,
    family,
    port,
    protocol: u.protocol as "http:" | "https:",
  };
}
