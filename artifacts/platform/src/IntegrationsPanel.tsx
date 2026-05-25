import { useState, useCallback } from "react";
import { ChevronDown, ChevronRight, X, Link, Key, Database, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { useWorkspace, IntegrationConnection, ScrapeResult } from "./WorkspaceContext";

export interface IntegrationOption {
  id: string;
  label: string;
  description: string;
  type: "hyperlink" | "api" | "database";
}

export const INTEGRATION_OPTIONS: IntegrationOption[] = [
  {
    id: "hyperlink",
    label: "Hyperlinks",
    description: "Connect web resources, data portals, and URLs as live reference sources for the workspace.",
    type: "hyperlink",
  },
  {
    id: "api",
    label: "API Keys",
    description: "Authenticate and connect external APIs and services using credentials.",
    type: "api",
  },
  {
    id: "database",
    label: "Database",
    description: "Connect external databases using host, port, and login credentials.",
    type: "database",
  },
];

function nanoid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function ConnectionItem({
  conn,
  scrapeResult,
  onRemove,
}: {
  conn: IntegrationConnection;
  scrapeResult?: ScrapeResult;
  onRemove: () => void;
}) {
  const [expanded, setExpanded] = useState(false);

  const Icon = conn.type === "hyperlink" ? Link : conn.type === "api" ? Key : Database;

  const summary =
    conn.type === "hyperlink"
      ? conn.url ?? ""
      : conn.type === "api"
      ? conn.keyPreview ?? "••••••••"
      : `${conn.host ?? ""}${conn.port ? `:${conn.port}` : ""}${conn.dbName ? `/${conn.dbName}` : ""}`;

  return (
    <div className="border border-gray-200 rounded-md overflow-hidden mb-1.5 bg-gray-50">
      <div className="flex items-center px-2.5 py-1.5">
        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1.5 flex-1 text-left min-w-0"
        >
          {expanded ? (
            <ChevronDown size={11} className="text-gray-400 shrink-0" />
          ) : (
            <ChevronRight size={11} className="text-gray-400 shrink-0" />
          )}
          <Icon size={11} className="text-[#8dc63f] shrink-0" />
          <span className="text-[11px] font-semibold text-gray-800 truncate">{conn.label}</span>
          <span className="ml-1.5 px-1.5 py-0.5 text-[9px] font-semibold bg-[#e8f5d0] text-[#4a7a10] rounded-full shrink-0 leading-none">
            {conn.type === "hyperlink" ? "URL" : conn.type === "api" ? "API" : "DB"}
          </span>
          {scrapeResult?.status === "loading" && (
            <Loader2 size={10} className="ml-auto mr-1 shrink-0 text-gray-400 animate-spin" />
          )}
          {scrapeResult?.status === "done" && (
            <CheckCircle2 size={10} className="ml-auto mr-1 shrink-0 text-[#8dc63f]" />
          )}
          {scrapeResult?.status === "error" && (
            <AlertCircle size={10} className="ml-auto mr-1 shrink-0 text-red-400" />
          )}
        </button>
        <button
          onClick={onRemove}
          className="ml-1 text-gray-300 hover:text-gray-500 transition-colors shrink-0"
        >
          <X size={11} />
        </button>
      </div>

      {expanded && (
        <div className="border-t border-gray-200 px-3 py-2 text-[10px] text-gray-500 space-y-1">
          {conn.type === "hyperlink" && (
            <a
              href={conn.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#6aaa1e] underline break-all block"
            >
              {conn.url}
            </a>
          )}
          {conn.type === "api" && (
            <>
              <div><span className="text-gray-400">Key:</span> {conn.keyPreview}</div>
              {conn.endpointUrl && (
                <div className="break-all"><span className="text-gray-400">Endpoint:</span> {conn.endpointUrl}</div>
              )}
            </>
          )}
          {conn.type === "database" && (
            <>
              <div><span className="text-gray-400">Host:</span> {conn.host}{conn.port ? `:${conn.port}` : ""}</div>
              {conn.dbName && <div><span className="text-gray-400">Database:</span> {conn.dbName}</div>}
              {conn.username && <div><span className="text-gray-400">User:</span> {conn.username}</div>}
            </>
          )}

          {scrapeResult?.status === "loading" && (
            <div className="mt-1 text-[9px] text-gray-400 italic">Fetching content…</div>
          )}
          {scrapeResult?.status === "done" && (
            <div className="mt-1.5 space-y-1">
              <div className="text-[9px] font-semibold text-[#4a7a10]">
                Indexed — {scrapeResult.wordCount.toLocaleString()} words · {(scrapeResult.charCount / 1024).toFixed(1)} KB
              </div>
              {scrapeResult.title && scrapeResult.title !== summary && (
                <div className="text-[9px] font-medium text-gray-600 truncate">{scrapeResult.title}</div>
              )}
              <p className="text-[9px] text-gray-400 leading-relaxed line-clamp-4">
                {scrapeResult.text.slice(0, 320).trim()}{scrapeResult.text.length > 320 ? "…" : ""}
              </p>
            </div>
          )}
          {scrapeResult?.status === "error" && (
            <div className="mt-1 text-[9px] text-red-400 break-words">
              Failed: {scrapeResult.error}
            </div>
          )}
          {conn.type === "database" && !scrapeResult && (
            <div className="mt-1 text-[9px] text-gray-400 italic">
              Database connections provide structural context to the workspace.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function HyperlinkForm({ cardId, onAdd }: { cardId: string; onAdd: (conn: IntegrationConnection) => void }) {
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");

  const handle = () => {
    const trimUrl = url.trim();
    const trimLabel = label.trim() || trimUrl;
    if (!trimUrl) return;
    onAdd({ id: nanoid(), cardId, type: "hyperlink", label: trimLabel, url: trimUrl });
    setLabel("");
    setUrl("");
  };

  return (
    <div className="space-y-1.5 mb-3">
      <input
        type="text"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder="Label (optional)"
        className="w-full text-[11px] border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#8dc63f] transition-colors placeholder-gray-300"
      />
      <input
        type="url"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handle()}
        placeholder="https://example.com/data"
        className="w-full text-[11px] border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#8dc63f] transition-colors placeholder-gray-300"
      />
      <button
        onClick={handle}
        disabled={!url.trim()}
        className="w-full py-1.5 text-[11px] font-semibold bg-[#8dc63f] hover:bg-[#7ab535] disabled:opacity-40 disabled:cursor-not-allowed text-black rounded-md transition-colors"
      >
        Connect &amp; Fetch
      </button>
    </div>
  );
}

function ApiKeyForm({
  cardId,
  onAdd,
}: {
  cardId: string;
  onAdd: (conn: IntegrationConnection, rawKey: string) => void;
}) {
  const [label, setLabel] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [endpointUrl, setEndpointUrl] = useState("");

  const handle = () => {
    const trimKey = apiKey.trim();
    const trimLabel = label.trim() || "API Service";
    if (!trimKey) return;
    const preview =
      trimKey.length > 8
        ? `${trimKey.slice(0, 4)}${"•".repeat(Math.min(trimKey.length - 8, 8))}${trimKey.slice(-4)}`
        : "••••••••";
    const conn: IntegrationConnection = {
      id: nanoid(),
      cardId,
      type: "api",
      label: trimLabel,
      keyPreview: preview,
      endpointUrl: endpointUrl.trim() || undefined,
    };
    onAdd(conn, trimKey);
    setLabel("");
    setApiKey("");
    setEndpointUrl("");
  };

  return (
    <div className="space-y-1.5 mb-3">
      <input
        type="text"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder="Service name (e.g. Census API)"
        className="w-full text-[11px] border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#8dc63f] transition-colors placeholder-gray-300"
      />
      <input
        type="password"
        value={apiKey}
        onChange={(e) => setApiKey(e.target.value)}
        placeholder="API key"
        className="w-full text-[11px] border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#8dc63f] transition-colors placeholder-gray-300 font-mono"
      />
      <input
        type="url"
        value={endpointUrl}
        onChange={(e) => setEndpointUrl(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handle()}
        placeholder="Endpoint URL to fetch (optional)"
        className="w-full text-[11px] border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#8dc63f] transition-colors placeholder-gray-300"
      />
      <button
        onClick={handle}
        disabled={!apiKey.trim()}
        className="w-full py-1.5 text-[11px] font-semibold bg-[#8dc63f] hover:bg-[#7ab535] disabled:opacity-40 disabled:cursor-not-allowed text-black rounded-md transition-colors"
      >
        Connect &amp; Fetch
      </button>
    </div>
  );
}

function DatabaseForm({ cardId, onAdd }: { cardId: string; onAdd: (conn: IntegrationConnection) => void }) {
  const [label, setLabel] = useState("");
  const [host, setHost] = useState("");
  const [port, setPort] = useState("");
  const [dbName, setDbName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const handle = () => {
    const trimHost = host.trim();
    if (!trimHost) return;
    onAdd({
      id: nanoid(),
      cardId,
      type: "database",
      label: label.trim() || dbName.trim() || trimHost,
      host: trimHost,
      port: port.trim(),
      dbName: dbName.trim(),
      username: username.trim(),
    });
    setLabel(""); setHost(""); setPort(""); setDbName(""); setUsername(""); setPassword("");
  };

  return (
    <div className="space-y-1.5 mb-3">
      <input
        type="text"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder="Connection label (optional)"
        className="w-full text-[11px] border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#8dc63f] transition-colors placeholder-gray-300"
      />
      <div className="flex gap-1.5">
        <input
          type="text"
          value={host}
          onChange={(e) => setHost(e.target.value)}
          placeholder="Host"
          className="flex-1 text-[11px] border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#8dc63f] transition-colors placeholder-gray-300"
        />
        <input
          type="text"
          value={port}
          onChange={(e) => setPort(e.target.value)}
          placeholder="Port"
          className="w-16 text-[11px] border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#8dc63f] transition-colors placeholder-gray-300"
        />
      </div>
      <input
        type="text"
        value={dbName}
        onChange={(e) => setDbName(e.target.value)}
        placeholder="Database name"
        className="w-full text-[11px] border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#8dc63f] transition-colors placeholder-gray-300"
      />
      <input
        type="text"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        placeholder="Username"
        className="w-full text-[11px] border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#8dc63f] transition-colors placeholder-gray-300"
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handle()}
        placeholder="Password"
        className="w-full text-[11px] border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#8dc63f] transition-colors placeholder-gray-300"
      />
      <button
        onClick={handle}
        disabled={!host.trim()}
        className="w-full py-1.5 text-[11px] font-semibold bg-[#8dc63f] hover:bg-[#7ab535] disabled:opacity-40 disabled:cursor-not-allowed text-black rounded-md transition-colors"
      >
        Connect
      </button>
    </div>
  );
}

export function IntegrationAccordionCard({
  option,
  isExpanded,
  onToggle,
  onRemove,
}: {
  option: IntegrationOption;
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
  autoIntegrate?: boolean;
}) {
  const {
    integrationConnections,
    addIntegrationConnection,
    removeIntegrationConnection,
    scrapeResults,
    setScrapeResult,
    clearScrapeResult,
    addToInventory,
    removeFromInventory,
    setIntegrationText,
  } = useWorkspace();

  const connections = integrationConnections.filter((c) => c.cardId === option.id);

  const triggerScrape = useCallback(
    async (conn: IntegrationConnection, rawKey?: string) => {
      const scrapeUrl = conn.type === "hyperlink" ? conn.url : conn.endpointUrl;
      if (!scrapeUrl) return;

      setScrapeResult(conn.id, {
        connId: conn.id,
        status: "loading",
        text: "",
        title: conn.label,
        wordCount: 0,
        charCount: 0,
        addedAt: Date.now(),
      });

      try {
        const body: Record<string, string> = {};
        if (conn.url) body.url = conn.url;
        if (conn.endpointUrl) body.endpointUrl = conn.endpointUrl;
        if (rawKey) body.apiKey = rawKey;

        const res = await fetch("/api/scrape", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        if (!res.ok) {
          const { error } = (await res.json()) as { error: string };
          setScrapeResult(conn.id, {
            connId: conn.id,
            status: "error",
            error,
            text: "",
            title: conn.label,
            wordCount: 0,
            charCount: 0,
            addedAt: Date.now(),
          });
          return;
        }

        const {
          text, title, wordCount, charCount,
          images = [],
          audio = [],
          videos = [],
        } = (await res.json()) as {
          text: string;
          title: string;
          wordCount: number;
          charCount: number;
          images?: Array<{ url: string; alt?: string; filename?: string; dataUrl?: string; mimeType?: string; size?: number }>;
          audio?: Array<{ url: string; label?: string; mimeType?: string }>;
          videos?: Array<{ url: string; label?: string; mimeType?: string }>;
        };

        const result: ScrapeResult = {
          connId: conn.id,
          status: "done",
          text,
          title: title || conn.label,
          wordCount,
          charCount,
          addedAt: Date.now(),
        };
        setScrapeResult(conn.id, result);

        setIntegrationText(`scraped-${conn.id}`, text.slice(0, 30000));

        // Text content
        addToInventory({
          id: `integration-${conn.id}`,
          categoryId: "integration",
          name: title || conn.label,
          mimeType: "text/plain",
          size: charCount,
          content: text,
          dataUrl: null,
          blobUrl: null,
          status: "ready",
          wordCount,
          charCount,
        });

        // Images (downloaded as base64 dataUrl by the backend)
        for (let i = 0; i < images.length; i++) {
          const img = images[i];
          if (!img.dataUrl) continue;
          addToInventory({
            id: `integration-${conn.id}-img-${i}`,
            categoryId: "integration",
            name: img.alt || img.filename || `Image ${i + 1} — ${title || conn.label}`,
            mimeType: img.mimeType || "image/jpeg",
            size: img.size || 0,
            content: null,
            dataUrl: img.dataUrl,
            blobUrl: null,
            status: "ready",
            wordCount: 0,
            charCount: 0,
          });
        }

        // Audio (stored as URL reference so the browser <audio> element can stream it)
        for (let i = 0; i < audio.length; i++) {
          const aud = audio[i];
          if (!aud.url) continue;
          addToInventory({
            id: `integration-${conn.id}-aud-${i}`,
            categoryId: "integration",
            name: aud.label || `Audio ${i + 1} — ${title || conn.label}`,
            mimeType: aud.mimeType || "audio/mpeg",
            size: 0,
            content: null,
            dataUrl: null,
            blobUrl: aud.url,
            status: "info",
            wordCount: 0,
            charCount: 0,
          });
        }

        // Videos (stored as URL reference so the browser <video> element can stream it)
        for (let i = 0; i < videos.length; i++) {
          const vid = videos[i];
          if (!vid.url) continue;
          addToInventory({
            id: `integration-${conn.id}-vid-${i}`,
            categoryId: "integration",
            name: vid.label || `Video ${i + 1} — ${title || conn.label}`,
            mimeType: vid.mimeType || "video/mp4",
            size: 0,
            content: null,
            dataUrl: null,
            blobUrl: vid.url,
            status: "info",
            wordCount: 0,
            charCount: 0,
          });
        }
      } catch (err) {
        const error = err instanceof Error ? err.message : String(err);
        setScrapeResult(conn.id, {
          connId: conn.id,
          status: "error",
          error,
          text: "",
          title: conn.label,
          wordCount: 0,
          charCount: 0,
          addedAt: Date.now(),
        });
      }
    },
    [setScrapeResult, addToInventory, setIntegrationText]
  );

  const handleAdd = useCallback(
    (conn: IntegrationConnection, rawKey?: string) => {
      addIntegrationConnection(conn);
      triggerScrape(conn, rawKey);
    },
    [addIntegrationConnection, triggerScrape]
  );

  const handleRemove = useCallback(
    (connId: string) => {
      removeIntegrationConnection(connId);
      clearScrapeResult(connId);
      removeFromInventory(`integration-${connId}`);
      setIntegrationText(`scraped-${connId}`, "");
    },
    [removeIntegrationConnection, clearScrapeResult, removeFromInventory, setIntegrationText]
  );

  const Icon = option.type === "hyperlink" ? Link : option.type === "api" ? Key : Database;

  const doneCount = connections.filter((c) => scrapeResults[c.id]?.status === "done").length;
  const loadingCount = connections.filter((c) => scrapeResults[c.id]?.status === "loading").length;

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 text-left">
          {isExpanded ? (
            <ChevronDown size={13} className="text-gray-400 shrink-0" />
          ) : (
            <ChevronRight size={13} className="text-gray-400 shrink-0" />
          )}
          <Icon size={12} className="text-[#8dc63f] shrink-0" />
          <span className="text-xs font-semibold text-gray-800">{option.label}</span>
          {connections.length > 0 && (
            <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-[#8dc63f] text-black rounded-full leading-none">
              {connections.length}
            </span>
          )}
          {loadingCount > 0 && (
            <Loader2 size={10} className="ml-1 text-gray-400 animate-spin shrink-0" />
          )}
          {loadingCount === 0 && doneCount > 0 && (
            <span className="ml-1 text-[9px] text-[#4a7a10] font-semibold shrink-0">
              {doneCount} indexed
            </span>
          )}
        </button>
        <button
          onClick={onRemove}
          className="ml-2 text-gray-300 hover:text-gray-500 transition-colors shrink-0"
        >
          <X size={12} />
        </button>
      </div>

      {isExpanded && (
        <div className="border-t border-gray-100 p-3">
          <p className="text-[10px] text-gray-400 leading-relaxed mb-3">{option.description}</p>

          {option.type === "hyperlink" && (
            <HyperlinkForm cardId={option.id} onAdd={handleAdd} />
          )}
          {option.type === "api" && (
            <ApiKeyForm cardId={option.id} onAdd={handleAdd} />
          )}
          {option.type === "database" && (
            <DatabaseForm cardId={option.id} onAdd={handleAdd} />
          )}

          {connections.length > 0 && (
            <div>
              <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wide mb-1.5">
                Connected sources
              </p>
              {connections.map((conn) => (
                <ConnectionItem
                  key={conn.id}
                  conn={conn}
                  scrapeResult={scrapeResults[conn.id]}
                  onRemove={() => handleRemove(conn.id)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
