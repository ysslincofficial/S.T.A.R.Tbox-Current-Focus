import { useState } from "react";
import { ChevronDown, ChevronRight, X, Link, Key, Database } from "lucide-react";
import { useWorkspace, IntegrationConnection } from "./WorkspaceContext";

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
  onRemove,
}: {
  conn: IntegrationConnection;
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
        </button>
        <button
          onClick={onRemove}
          className="ml-2 text-gray-300 hover:text-gray-500 transition-colors shrink-0"
        >
          <X size={11} />
        </button>
      </div>

      {expanded && (
        <div className="border-t border-gray-200 px-3 py-2 text-[10px] text-gray-500 space-y-0.5">
          {conn.type === "hyperlink" && (
            <a
              href={conn.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#6aaa1e] underline break-all"
            >
              {conn.url}
            </a>
          )}
          {conn.type === "api" && (
            <>
              <div><span className="text-gray-400">Key:</span> {conn.keyPreview}</div>
            </>
          )}
          {conn.type === "database" && (
            <>
              <div><span className="text-gray-400">Host:</span> {conn.host}{conn.port ? `:${conn.port}` : ""}</div>
              {conn.dbName && <div><span className="text-gray-400">Database:</span> {conn.dbName}</div>}
              {conn.username && <div><span className="text-gray-400">User:</span> {conn.username}</div>}
            </>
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
        Connect
      </button>
    </div>
  );
}

function ApiKeyForm({ cardId, onAdd }: { cardId: string; onAdd: (conn: IntegrationConnection) => void }) {
  const [label, setLabel] = useState("");
  const [apiKey, setApiKey] = useState("");

  const handle = () => {
    const trimKey = apiKey.trim();
    const trimLabel = label.trim() || "API Service";
    if (!trimKey) return;
    const preview = trimKey.length > 8
      ? `${trimKey.slice(0, 4)}${"•".repeat(Math.min(trimKey.length - 8, 8))}${trimKey.slice(-4)}`
      : "••••••••";
    onAdd({ id: nanoid(), cardId, type: "api", label: trimLabel, keyPreview: preview });
    setLabel("");
    setApiKey("");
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
        onKeyDown={(e) => e.key === "Enter" && handle()}
        placeholder="API key"
        className="w-full text-[11px] border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#8dc63f] transition-colors placeholder-gray-300 font-mono"
      />
      <button
        onClick={handle}
        disabled={!apiKey.trim()}
        className="w-full py-1.5 text-[11px] font-semibold bg-[#8dc63f] hover:bg-[#7ab535] disabled:opacity-40 disabled:cursor-not-allowed text-black rounded-md transition-colors"
      >
        Connect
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
  const { integrationConnections, addIntegrationConnection, removeIntegrationConnection } = useWorkspace();
  const connections = integrationConnections.filter((c) => c.cardId === option.id);

  const Icon = option.type === "hyperlink" ? Link : option.type === "api" ? Key : Database;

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
            <HyperlinkForm cardId={option.id} onAdd={addIntegrationConnection} />
          )}
          {option.type === "api" && (
            <ApiKeyForm cardId={option.id} onAdd={addIntegrationConnection} />
          )}
          {option.type === "database" && (
            <DatabaseForm cardId={option.id} onAdd={addIntegrationConnection} />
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
                  onRemove={() => removeIntegrationConnection(conn.id)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
