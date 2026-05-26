import { useState, useCallback } from "react";
import {
  ChevronDown, ChevronRight, X, Link, Key, Database,
  Loader2, CheckCircle2, AlertCircle, FileText, Globe,
  Rss, Map, FileCode, BookOpen, LayoutList,
} from "lucide-react";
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

// ── Deep scan badge ─────────────────────────────────────────────────────────────

function DeepBadge({ icon: Icon, label, count }: { icon: React.ElementType; label: string; count?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#e8f5d0] text-[#4a7a10] rounded text-[9px] font-semibold leading-none">
      <Icon size={8} />
      {count !== undefined ? `${count} ${label}` : label}
    </span>
  );
}

// ── Connection item ─────────────────────────────────────────────────────────────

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
    conn.type === "hyperlink" ? conn.url ?? ""
      : conn.type === "api" ? conn.keyPreview ?? "••••••••"
      : `${conn.host ?? ""}${conn.port ? `:${conn.port}` : ""}${conn.dbName ? `/${conn.dbName}` : ""}`;

  const deep = scrapeResult?.deep;

  return (
    <div className="border border-gray-200 rounded-md overflow-hidden mb-1.5 bg-gray-50">
      <div className="flex items-center px-2.5 py-1.5">
        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1.5 flex-1 text-left min-w-0"
        >
          {expanded
            ? <ChevronDown size={11} className="text-gray-400 shrink-0" />
            : <ChevronRight size={11} className="text-gray-400 shrink-0" />}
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
        <div className="border-t border-gray-200 px-3 py-2 text-[10px] text-gray-500 space-y-2">
          {conn.type === "hyperlink" && (
            <a href={conn.url} target="_blank" rel="noopener noreferrer" className="text-[#6aaa1e] underline break-all block">
              {conn.url}
            </a>
          )}
          {conn.type === "api" && (
            <>
              <div><span className="text-gray-400">Key:</span> {conn.keyPreview}</div>
              {conn.endpointUrl && <div className="break-all"><span className="text-gray-400">Endpoint:</span> {conn.endpointUrl}</div>}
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
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-[9px] text-gray-400 italic">
                <Loader2 size={9} className="animate-spin" />
                Fetching surface content…
              </div>
              <div className="flex items-center gap-1.5 text-[9px] text-gray-400 italic">
                <Loader2 size={9} className="animate-spin" />
                Running deep scan (robots.txt, sitemap, feeds, sub-pages…)
              </div>
            </div>
          )}

          {scrapeResult?.status === "done" && (
            <div className="space-y-2">
              <div className="text-[9px] font-semibold text-[#4a7a10]">
                {scrapeResult.wordCount.toLocaleString()} words · {(scrapeResult.charCount / 1024).toFixed(1)} KB surface content
              </div>
              {scrapeResult.title && scrapeResult.title !== summary && (
                <div className="text-[9px] font-medium text-gray-600 truncate">{scrapeResult.title}</div>
              )}
              {deep && deep.inventoryItemsAdded > 0 && (
                <div>
                  <p className="text-[9px] font-semibold text-gray-500 mb-1 uppercase tracking-wider">
                    Deep scan — {deep.inventoryItemsAdded} items saved to Inventory
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {deep.hasStructuredData && <DeepBadge icon={FileCode} label="JSON-LD" />}
                    {deep.hasMeta && <DeepBadge icon={FileText} label="Meta" />}
                    {deep.hasRobots && <DeepBadge icon={Globe} label="robots.txt" />}
                    {deep.sitemapPageCount !== null && <DeepBadge icon={Map} label="pages" count={deep.sitemapPageCount} />}
                    {deep.feedCount > 0 && <DeepBadge icon={Rss} label="feeds" count={deep.feedCount} />}
                    {deep.subPageCount > 0 && <DeepBadge icon={BookOpen} label="sub-pages" count={deep.subPageCount} />}
                    {deep.linkedFileCount > 0 && <DeepBadge icon={LayoutList} label="data files" count={deep.linkedFileCount} />}
                  </div>
                </div>
              )}
              <p className="text-[9px] text-gray-400 leading-relaxed line-clamp-3">
                {scrapeResult.text.slice(0, 280).trim()}{scrapeResult.text.length > 280 ? "…" : ""}
              </p>
            </div>
          )}

          {scrapeResult?.status === "error" && (
            <div className="text-[9px] text-red-400 break-words">
              Failed: {scrapeResult.error}
            </div>
          )}
          {conn.type === "database" && !scrapeResult && (
            <div className="text-[9px] text-gray-400 italic">
              Database connections provide structural context to the workspace.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Forms ───────────────────────────────────────────────────────────────────────

function HyperlinkForm({ cardId, onAdd }: { cardId: string; onAdd: (conn: IntegrationConnection) => void }) {
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const handle = () => {
    const trimUrl = url.trim();
    if (!trimUrl) return;
    onAdd({ id: nanoid(), cardId, type: "hyperlink", label: label.trim() || trimUrl, url: trimUrl });
    setLabel(""); setUrl("");
  };
  return (
    <div className="space-y-1.5 mb-3">
      <input type="text" value={label} onChange={(e) => setLabel(e.target.value)}
        placeholder="Label (optional)"
        className="w-full text-[11px] border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#8dc63f] transition-colors placeholder-gray-300" />
      <input type="url" value={url} onChange={(e) => setUrl(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handle()}
        placeholder="https://example.com"
        className="w-full text-[11px] border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#8dc63f] transition-colors placeholder-gray-300" />
      <button onClick={handle} disabled={!url.trim()}
        className="w-full py-1.5 text-[11px] font-semibold bg-[#8dc63f] hover:bg-[#7ab535] disabled:opacity-40 disabled:cursor-not-allowed text-black rounded-md transition-colors">
        Connect &amp; Deep Scan
      </button>
    </div>
  );
}

function ApiKeyForm({ cardId, onAdd }: { cardId: string; onAdd: (conn: IntegrationConnection, rawKey: string) => void }) {
  const [label, setLabel] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [endpointUrl, setEndpointUrl] = useState("");
  const handle = () => {
    const trimKey = apiKey.trim();
    if (!trimKey) return;
    const preview = trimKey.length > 8
      ? `${trimKey.slice(0, 4)}${"•".repeat(Math.min(trimKey.length - 8, 8))}${trimKey.slice(-4)}`
      : "••••••••";
    const conn: IntegrationConnection = {
      id: nanoid(), cardId, type: "api",
      label: label.trim() || "API Service",
      keyPreview: preview,
      endpointUrl: endpointUrl.trim() || undefined,
    };
    onAdd(conn, trimKey);
    setLabel(""); setApiKey(""); setEndpointUrl("");
  };
  return (
    <div className="space-y-1.5 mb-3">
      <input type="text" value={label} onChange={(e) => setLabel(e.target.value)}
        placeholder="Service name (e.g. Census API)"
        className="w-full text-[11px] border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#8dc63f] transition-colors placeholder-gray-300" />
      <input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)}
        placeholder="API key"
        className="w-full text-[11px] border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#8dc63f] transition-colors placeholder-gray-300 font-mono" />
      <input type="url" value={endpointUrl} onChange={(e) => setEndpointUrl(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handle()}
        placeholder="Endpoint URL to fetch (optional)"
        className="w-full text-[11px] border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#8dc63f] transition-colors placeholder-gray-300" />
      <button onClick={handle} disabled={!apiKey.trim()}
        className="w-full py-1.5 text-[11px] font-semibold bg-[#8dc63f] hover:bg-[#7ab535] disabled:opacity-40 disabled:cursor-not-allowed text-black rounded-md transition-colors">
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
  const handle = () => {
    const trimHost = host.trim();
    if (!trimHost) return;
    onAdd({
      id: nanoid(), cardId, type: "database",
      label: label.trim() || dbName.trim() || trimHost,
      host: trimHost, port: port.trim(), dbName: dbName.trim(), username: username.trim(),
    });
    setLabel(""); setHost(""); setPort(""); setDbName(""); setUsername("");
  };
  return (
    <div className="space-y-1.5 mb-3">
      <input type="text" value={label} onChange={(e) => setLabel(e.target.value)}
        placeholder="Connection label (optional)"
        className="w-full text-[11px] border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#8dc63f] transition-colors placeholder-gray-300" />
      <div className="flex gap-1.5">
        <input type="text" value={host} onChange={(e) => setHost(e.target.value)} placeholder="Host"
          className="flex-1 text-[11px] border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#8dc63f] transition-colors placeholder-gray-300" />
        <input type="text" value={port} onChange={(e) => setPort(e.target.value)} placeholder="Port"
          className="w-16 text-[11px] border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#8dc63f] transition-colors placeholder-gray-300" />
      </div>
      <input type="text" value={dbName} onChange={(e) => setDbName(e.target.value)} placeholder="Database name"
        className="w-full text-[11px] border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#8dc63f] transition-colors placeholder-gray-300" />
      <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username"
        className="w-full text-[11px] border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#8dc63f] transition-colors placeholder-gray-300" />
      <button onClick={handle} disabled={!host.trim()}
        className="w-full py-1.5 text-[11px] font-semibold bg-[#8dc63f] hover:bg-[#7ab535] disabled:opacity-40 disabled:cursor-not-allowed text-black rounded-md transition-colors">
        Connect
      </button>
    </div>
  );
}

// ── Deep API response types ─────────────────────────────────────────────────────

interface FeedEntry { title: string; url: string; summary: string; publishedAt?: string }
interface ScrapedFeed { url: string; title: string; entries: FeedEntry[]; text: string }
interface SubPage { url: string; title: string; text: string; wordCount: number }
interface LinkedFile { url: string; filename: string; type: string; content: string; wordCount: number }
interface DeepScrapeResponse {
  text: string;
  title: string;
  wordCount: number;
  charCount: number;
  images?: Array<{ url: string; alt?: string; filename?: string; dataUrl?: string; mimeType?: string; size?: number }>;
  audio?: Array<{ url: string; label?: string; mimeType?: string }>;
  videos?: Array<{ url: string; label?: string; mimeType?: string }>;
  // Deep extraction
  structuredData?: string | null;
  metaText?: string | null;
  robotsText?: string | null;
  sitemap?: { url: string; pageCount: number; text: string } | null;
  feeds?: (ScrapedFeed & { text: string })[];
  subPages?: SubPage[];
  linkedFiles?: LinkedFile[];
}

// ── Accordion card ──────────────────────────────────────────────────────────────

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
        connId: conn.id, status: "loading",
        text: "", title: conn.label,
        wordCount: 0, charCount: 0, addedAt: Date.now(),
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
            connId: conn.id, status: "error", error,
            text: "", title: conn.label,
            wordCount: 0, charCount: 0, addedAt: Date.now(),
          });
          return;
        }

        const data = (await res.json()) as DeepScrapeResponse;
        const {
          text, title, wordCount, charCount,
          images = [], audio = [], videos = [],
          structuredData, metaText, robotsText,
          sitemap, feeds = [], subPages = [], linkedFiles = [],
        } = data;

        // ── Save main text to integration corpus ────────────────────────────
        setIntegrationText(`scraped-${conn.id}`, text.slice(0, 30000));

        let inventoryCount = 0;

        // ── Inventory: main page content ────────────────────────────────────
        addToInventory({
          id: `integration-${conn.id}`,
          categoryId: "integration",
          name: title || conn.label,
          mimeType: "text/plain",
          size: charCount,
          content: text,
          dataUrl: null, blobUrl: null,
          status: "ready",
          wordCount, charCount,
        });
        inventoryCount++;

        // ── Inventory: images ───────────────────────────────────────────────
        for (let i = 0; i < images.length; i++) {
          const img = images[i];
          if (!img.dataUrl) continue;
          addToInventory({
            id: `integration-${conn.id}-img-${i}`,
            categoryId: "integration",
            name: img.alt || img.filename || `Image ${i + 1} — ${title || conn.label}`,
            mimeType: img.mimeType || "image/jpeg",
            size: img.size || 0,
            content: null, dataUrl: img.dataUrl, blobUrl: null,
            status: "ready", wordCount: 0, charCount: 0,
          });
          inventoryCount++;
        }

        // ── Inventory: audio ────────────────────────────────────────────────
        for (let i = 0; i < audio.length; i++) {
          const aud = audio[i];
          if (!aud.url) continue;
          addToInventory({
            id: `integration-${conn.id}-aud-${i}`,
            categoryId: "integration",
            name: aud.label || `Audio ${i + 1} — ${title || conn.label}`,
            mimeType: aud.mimeType || "audio/mpeg",
            size: 0, content: null, dataUrl: null, blobUrl: aud.url,
            status: "info", wordCount: 0, charCount: 0,
          });
          inventoryCount++;
        }

        // ── Inventory: video ────────────────────────────────────────────────
        for (let i = 0; i < videos.length; i++) {
          const vid = videos[i];
          if (!vid.url) continue;
          addToInventory({
            id: `integration-${conn.id}-vid-${i}`,
            categoryId: "integration",
            name: vid.label || `Video ${i + 1} — ${title || conn.label}`,
            mimeType: vid.mimeType || "video/mp4",
            size: 0, content: null, dataUrl: null, blobUrl: vid.url,
            status: "info", wordCount: 0, charCount: 0,
          });
          inventoryCount++;
        }

        // ── Inventory: structured data (JSON-LD) ────────────────────────────
        if (structuredData && structuredData.trim()) {
          const wc = structuredData.trim().split(/\s+/).length;
          addToInventory({
            id: `integration-${conn.id}-jsonld`,
            categoryId: "integration",
            name: `Structured Data (JSON-LD) — ${title || conn.label}`,
            mimeType: "application/json",
            size: structuredData.length,
            content: structuredData, dataUrl: null, blobUrl: null,
            status: "ready", wordCount: wc, charCount: structuredData.length,
          });
          setIntegrationText(`scraped-${conn.id}-jsonld`, structuredData.slice(0, 10000));
          inventoryCount++;
        }

        // ── Inventory: meta / Open Graph ────────────────────────────────────
        if (metaText && metaText.trim()) {
          const wc = metaText.trim().split(/\s+/).length;
          addToInventory({
            id: `integration-${conn.id}-meta`,
            categoryId: "integration",
            name: `Page Metadata — ${title || conn.label}`,
            mimeType: "text/plain",
            size: metaText.length,
            content: metaText, dataUrl: null, blobUrl: null,
            status: "ready", wordCount: wc, charCount: metaText.length,
          });
          setIntegrationText(`scraped-${conn.id}-meta`, metaText);
          inventoryCount++;
        }

        // ── Inventory: robots.txt ────────────────────────────────────────────
        if (robotsText && robotsText.trim()) {
          const wc = robotsText.trim().split(/\s+/).length;
          addToInventory({
            id: `integration-${conn.id}-robots`,
            categoryId: "integration",
            name: `robots.txt — ${title || conn.label}`,
            mimeType: "text/plain",
            size: robotsText.length,
            content: robotsText, dataUrl: null, blobUrl: null,
            status: "ready", wordCount: wc, charCount: robotsText.length,
          });
          setIntegrationText(`scraped-${conn.id}-robots`, robotsText);
          inventoryCount++;
        }

        // ── Inventory: sitemap ───────────────────────────────────────────────
        if (sitemap && sitemap.text) {
          const wc = sitemap.text.trim().split(/\s+/).length;
          addToInventory({
            id: `integration-${conn.id}-sitemap`,
            categoryId: "integration",
            name: `Sitemap (${sitemap.pageCount} pages) — ${title || conn.label}`,
            mimeType: "text/plain",
            size: sitemap.text.length,
            content: sitemap.text, dataUrl: null, blobUrl: null,
            status: "ready", wordCount: wc, charCount: sitemap.text.length,
          });
          setIntegrationText(`scraped-${conn.id}-sitemap`, sitemap.text.slice(0, 15000));
          inventoryCount++;
        }

        // ── Inventory: RSS/Atom feeds ────────────────────────────────────────
        for (let i = 0; i < feeds.length; i++) {
          const feed = feeds[i];
          if (!feed.text?.trim()) continue;
          const wc = feed.text.trim().split(/\s+/).length;
          addToInventory({
            id: `integration-${conn.id}-feed-${i}`,
            categoryId: "integration",
            name: `Feed: ${feed.title} — ${title || conn.label}`,
            mimeType: "text/plain",
            size: feed.text.length,
            content: feed.text, dataUrl: null, blobUrl: null,
            status: "ready", wordCount: wc, charCount: feed.text.length,
          });
          setIntegrationText(`scraped-${conn.id}-feed-${i}`, feed.text.slice(0, 10000));
          inventoryCount++;
        }

        // ── Inventory: sub-pages ─────────────────────────────────────────────
        for (let i = 0; i < subPages.length; i++) {
          const page = subPages[i];
          if (!page.text?.trim()) continue;
          addToInventory({
            id: `integration-${conn.id}-sub-${i}`,
            categoryId: "integration",
            name: `${page.title} — sub-page`,
            mimeType: "text/plain",
            size: page.text.length,
            content: page.text, dataUrl: null, blobUrl: null,
            status: "ready", wordCount: page.wordCount, charCount: page.text.length,
          });
          setIntegrationText(`scraped-${conn.id}-sub-${i}`, page.text.slice(0, 8000));
          inventoryCount++;
        }

        // ── Inventory: linked data files ─────────────────────────────────────
        for (let i = 0; i < linkedFiles.length; i++) {
          const file = linkedFiles[i];
          if (!file.content?.trim()) continue;
          const mimeType = file.type === "csv" ? "text/csv"
            : file.type === "xml" || file.type === "rss" ? "application/xml"
            : "application/json";
          addToInventory({
            id: `integration-${conn.id}-file-${i}`,
            categoryId: "integration",
            name: `${file.filename} — data file`,
            mimeType,
            size: file.content.length,
            content: file.content, dataUrl: null, blobUrl: null,
            status: "ready", wordCount: file.wordCount, charCount: file.content.length,
          });
          setIntegrationText(`scraped-${conn.id}-file-${i}`, file.content.slice(0, 8000));
          inventoryCount++;
        }

        // ── Set final scrape result with deep summary ────────────────────────
        setScrapeResult(conn.id, {
          connId: conn.id,
          status: "done",
          text,
          title: title || conn.label,
          wordCount, charCount,
          addedAt: Date.now(),
          deep: {
            hasStructuredData: !!(structuredData?.trim()),
            hasMeta: !!(metaText?.trim()),
            hasRobots: !!(robotsText?.trim()),
            sitemapPageCount: sitemap?.pageCount ?? null,
            feedCount: feeds.filter((f) => !!f.text?.trim()).length,
            subPageCount: subPages.filter((p) => !!p.text?.trim()).length,
            linkedFileCount: linkedFiles.filter((f) => !!f.content?.trim()).length,
            inventoryItemsAdded: inventoryCount,
          },
        });

      } catch (err) {
        const error = err instanceof Error ? err.message : String(err);
        setScrapeResult(conn.id, {
          connId: conn.id, status: "error", error,
          text: "", title: conn.label,
          wordCount: 0, charCount: 0, addedAt: Date.now(),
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
      // Remove all inventory items associated with this connection
      const prefixes = [
        `integration-${connId}`,
        `integration-${connId}-jsonld`, `integration-${connId}-meta`,
        `integration-${connId}-robots`, `integration-${connId}-sitemap`,
      ];
      for (const prefix of prefixes) removeFromInventory(prefix);
      for (let i = 0; i < 12; i++) {
        removeFromInventory(`integration-${connId}-img-${i}`);
        removeFromInventory(`integration-${connId}-aud-${i}`);
        removeFromInventory(`integration-${connId}-vid-${i}`);
        removeFromInventory(`integration-${connId}-feed-${i}`);
        removeFromInventory(`integration-${connId}-sub-${i}`);
        removeFromInventory(`integration-${connId}-file-${i}`);
      }
      // Clear integration texts
      setIntegrationText(`scraped-${connId}`, "");
      for (const suffix of ["jsonld", "meta", "robots", "sitemap"]) {
        setIntegrationText(`scraped-${connId}-${suffix}`, "");
      }
      for (let i = 0; i < 12; i++) {
        setIntegrationText(`scraped-${connId}-feed-${i}`, "");
        setIntegrationText(`scraped-${connId}-sub-${i}`, "");
        setIntegrationText(`scraped-${connId}-file-${i}`, "");
      }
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
          {isExpanded
            ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <Icon size={12} className="text-[#8dc63f] shrink-0" />
          <span className="text-xs font-semibold text-gray-800">{option.label}</span>
          {connections.length > 0 && (
            <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-[#8dc63f] text-black rounded-full leading-none">
              {connections.length}
            </span>
          )}
          {loadingCount > 0 && <Loader2 size={10} className="ml-1 text-gray-400 animate-spin shrink-0" />}
          {loadingCount === 0 && doneCount > 0 && (
            <span className="ml-1 text-[9px] text-[#4a7a10] font-semibold shrink-0">{doneCount} indexed</span>
          )}
        </button>
        <button onClick={onRemove} className="ml-2 text-gray-300 hover:text-gray-500 transition-colors shrink-0">
          <X size={12} />
        </button>
      </div>

      {isExpanded && (
        <div className="border-t border-gray-100 p-3">
          <p className="text-[10px] text-gray-400 leading-relaxed mb-2">{option.description}</p>
          {option.type === "hyperlink" && (
            <p className="text-[9px] text-gray-400 italic mb-3 leading-relaxed">
              Deep scan: fetches robots.txt, sitemap, RSS feeds, JSON-LD structured data, Open Graph metadata, and key sub-pages — saving each to Inventory.
            </p>
          )}

          {option.type === "hyperlink" && <HyperlinkForm cardId={option.id} onAdd={handleAdd} />}
          {option.type === "api" && <ApiKeyForm cardId={option.id} onAdd={handleAdd} />}
          {option.type === "database" && <DatabaseForm cardId={option.id} onAdd={handleAdd} />}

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
