import { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef, ReactNode } from "react";
import {
  deleteInventoryRow,
  fetchInventoryRows,
  inventoryPayload,
  inventoryRowToRecord,
  putInventoryRow,
  type InventoryStructured,
} from "./lib/inventory-persistence.js";
import { apiFetch } from "./lib/api-auth.js";

export interface IngestedFile {
  id: string;
  categoryId: string;
  name: string;
  mimeType: string;
  size: number;
  content: string | null;
  dataUrl: string | null;
  blobUrl: string | null;
  status: "processing" | "ready" | "info";
  wordCount: number;
  charCount: number;
  structured?: InventoryStructured;
}

// ── Document Store ──────────────────────────────────────────────────────────
// The explicit go-between layer between Brainstorm uploads and downstream panels.
// Holds full extracted content per file; also produces a bounded corpus for API calls.

export interface DocumentEntry {
  id: string;
  name: string;
  ext: string;
  mimeType: string;
  size: number;
  wordCount: number;
  charCount: number;
  content: string;  // full extracted text (empty string for binary/media)
  isText: boolean;  // true when textual content was extracted
}

export interface ScrapeDeepSummary {
  hasStructuredData: boolean;
  hasMeta: boolean;
  hasRobots: boolean;
  sitemapPageCount: number | null;
  feedCount: number;
  subPageCount: number;
  linkedFileCount: number;
  inventoryItemsAdded: number;
}

export interface ScrapeResult {
  connId: string;
  status: "loading" | "done" | "error";
  text: string;
  title: string;
  wordCount: number;
  charCount: number;
  addedAt: number;
  error?: string;
  deep?: ScrapeDeepSummary;
  truncated?: boolean;
}

export interface IntegrationConnection {
  id: string;
  cardId: string;
  type: "hyperlink" | "api" | "database";
  label: string;
  url?: string;
  keyPreview?: string;
  endpointUrl?: string;
  host?: string;
  port?: string;
  dbName?: string;
  username?: string;
}

export interface InsightCard {
  id: string;
  title: string;
  lens: string;
  finding: string;
  action: string;
  tension: string;
}

export interface PersonalStyleCard {
  id: string;
  dimension: string;
  recommendation: string;
  rationale: string;
  signals: string[];
}

export type InventorySortMode = "alpha" | "date" | "type";

export interface GeoLocation {
  lat: number;
  lng: number;
  display: string;
  city?: string;
  country?: string;
}

interface WorkspaceContextValue {
  ingestedFiles: IngestedFile[];
  addFile: (file: IngestedFile) => void;
  removeFile: (id: string) => void;
  notes: string;
  setNotes: (notes: string) => void;
  integrationTexts: Record<string, string>;
  setIntegrationText: (id: string, text: string) => void;
  integrationConnections: IntegrationConnection[];
  addIntegrationConnection: (conn: IntegrationConnection) => void;
  removeIntegrationConnection: (id: string) => void;
  scrapeResults: Record<string, ScrapeResult>;
  setScrapeResult: (connId: string, result: ScrapeResult) => void;
  clearScrapeResult: (connId: string) => void;
  activeFrameworkIds: string[];
  toggleFrameworkFilter: (id: string) => void;
  setActiveFrameworkIds: (ids: string[]) => void;
  insightCards: InsightCard[];
  setInsightCards: (cards: InsightCard[]) => void;
  personalStyleCards: PersonalStyleCard[];
  setPersonalStyleCards: (cards: PersonalStyleCard[]) => void;
  inventorySortMode: InventorySortMode | null;
  setInventorySortMode: (mode: InventorySortMode | null) => void;
  inventoryFiles: IngestedFile[];
  addToInventory: (file: IngestedFile) => void;
  removeFromInventory: (id: string) => void;
  location: GeoLocation | null;
  setLocation: (loc: GeoLocation | null) => void;
  // ── Pipeline signals ─────────────────────────────────────────────────────────
  ecosystemScores: Record<string, number>;
  setEcosystemScore: (key: string, value: number) => void;
  topPriorityLens: string | null;
  setTopPriorityLens: (lens: string | null) => void;
  designSignal: string | null;
  setDesignSignal: (signal: string | null) => void;
  // ── Document Store ───────────────────────────────────────────────────────────
  documentEntries: DocumentEntry[];  // full content per file — the go-between store
  documentCorpus: string;            // bounded excerpt for API consumption
  // ── Derived text ─────────────────────────────────────────────────────────────
  brainstormText: string;
  fullText: string;
  brainstormWordCount: number;
  integrationWordCount: number;
  // ── Integration connections payload ──────────────────────────────────────────
  integrationConnectionsPayload: {
    hyperlinks: Array<{ label: string; url: string }>;
    apis: Array<{ label: string }>;
    databases: Array<{ label: string }>;
    totalCount: number;
  };
  // ── Session ─────────────────────────────────────────────────────────────────
  sessionId: string | null;
  newSession: () => Promise<void>;
  // ── Submit gate ─────────────────────────────────────────────────────────────
  submitCount: number;
  triggerSubmit: () => void;
  // ── Synthesis state (populated by PipelineBridge on Submit) ─────────────────
  synthesisLoading: boolean;
  setSynthesisLoading: (v: boolean) => void;
  synthesisError: string | null;
  setSynthesisError: (v: string | null) => void;
  synthesisStream: string;
  setSynthesisStream: (update: string | ((prev: string) => string)) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue>({
  ingestedFiles: [],
  addFile: () => {},
  removeFile: () => {},
  notes: "",
  setNotes: () => {},
  integrationTexts: {},
  setIntegrationText: () => {},
  integrationConnections: [],
  addIntegrationConnection: () => {},
  removeIntegrationConnection: () => {},
  scrapeResults: {},
  setScrapeResult: () => {},
  clearScrapeResult: () => {},
  activeFrameworkIds: [],
  toggleFrameworkFilter: () => {},
  setActiveFrameworkIds: () => {},
  insightCards: [],
  setInsightCards: () => {},
  personalStyleCards: [],
  setPersonalStyleCards: () => {},
  inventorySortMode: null,
  setInventorySortMode: () => {},
  inventoryFiles: [],
  addToInventory: () => {},
  removeFromInventory: () => {},
  location: null,
  setLocation: () => {},
  ecosystemScores: {},
  setEcosystemScore: () => {},
  topPriorityLens: null,
  setTopPriorityLens: () => {},
  designSignal: null,
  setDesignSignal: () => {},
  documentEntries: [],
  documentCorpus: "",
  brainstormText: "",
  fullText: "",
  brainstormWordCount: 0,
  integrationWordCount: 0,
  integrationConnectionsPayload: { hyperlinks: [], apis: [], databases: [], totalCount: 0 },
  sessionId: null,
  newSession: async () => {},
  submitCount: 0,
  triggerSubmit: () => {},
  synthesisLoading: false,
  setSynthesisLoading: () => {},
  synthesisError: null,
  setSynthesisError: () => {},
  synthesisStream: "",
  setSynthesisStream: () => {},
});

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [ingestedFiles, setIngestedFiles] = useState<IngestedFile[]>([]);
  const [notes, setNotesState] = useState<string>("");
  const [integrationTexts, setIntegrationTextsState] = useState<Record<string, string>>({});
  const [integrationConnections, setIntegrationConnections] = useState<IntegrationConnection[]>(() => {
    try { return JSON.parse(localStorage.getItem("startbox:connections") ?? "[]") as IntegrationConnection[]; } catch { return []; }
  });
  const [scrapeResults, setScrapeResultsState] = useState<Record<string, ScrapeResult>>(() => {
    try { return JSON.parse(localStorage.getItem("startbox:scrapes") ?? "{}") as Record<string, ScrapeResult>; } catch { return {}; }
  });
  const [activeFrameworkIds, setActiveFrameworkIds] = useState<string[]>([]);
  const [insightCards, setInsightCardsState] = useState<InsightCard[]>([]);
  const [personalStyleCards, setPersonalStyleCardsState] = useState<PersonalStyleCard[]>([]);
  const [inventorySortMode, setInventorySortModeState] = useState<InventorySortMode | null>(null);
  const [inventoryFiles, setInventoryFiles] = useState<IngestedFile[]>([]);
  const [location, setLocationState] = useState<GeoLocation | null>(null);
  const [ecosystemScores, setEcosystemScoresState] = useState<Record<string, number>>({});
  const [topPriorityLens, setTopPriorityLensState] = useState<string | null>(null);
  const [designSignal, setDesignSignalState] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [inventoryReady, setInventoryReady] = useState(false);
  const notesDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inventoryReadyRef = useRef(false);
  const inventoryFilesRef = useRef<IngestedFile[]>([]);
  const sessionIdRef = useRef<string | null>(null);
  const pendingInventoryWritesRef = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const inventorySignaturesRef = useRef(new Map<string, string>());

  const commitInventoryFiles = useCallback((updater: (prev: IngestedFile[]) => IngestedFile[]) => {
    const next = updater(inventoryFilesRef.current);
    inventoryFilesRef.current = next;
    setInventoryFiles(next);
  }, []);

  const cancelInventoryWrite = useCallback((id: string) => {
    const pending = pendingInventoryWritesRef.current.get(id);
    if (pending) {
      clearTimeout(pending);
      pendingInventoryWritesRef.current.delete(id);
    }
  }, []);

  const scheduleInventoryWrite = useCallback((file: IngestedFile) => {
    if (!inventoryReadyRef.current || !sessionIdRef.current) return;
    const signature = JSON.stringify(inventoryPayload(file, sessionIdRef.current));
    if (inventorySignaturesRef.current.get(file.id) === signature) return;

    cancelInventoryWrite(file.id);
    const timer = setTimeout(() => {
      pendingInventoryWritesRef.current.delete(file.id);
      const sid = sessionIdRef.current;
      if (!sid || !inventoryReadyRef.current) return;
      putInventoryRow(file.id, file, sid)
        .then(() => inventorySignaturesRef.current.set(file.id, signature))
        .catch(() => {});
    }, 250);
    pendingInventoryWritesRef.current.set(file.id, timer);
  }, [cancelInventoryWrite]);

  const persistInventoryFile = useCallback((file: IngestedFile) => {
    commitInventoryFiles((prev) =>
      prev.some((item) => item.id === file.id)
        ? prev.map((item) => (item.id === file.id ? file : item))
        : [...prev, file]
    );
    scheduleInventoryWrite(file);
  }, [commitInventoryFiles, scheduleInventoryWrite]);

  const dropInventoryFile = useCallback((id: string) => {
    cancelInventoryWrite(id);
    inventorySignaturesRef.current.delete(id);
    const removed = inventoryFilesRef.current.find((item) => item.id === id);
    if (removed?.blobUrl) URL.revokeObjectURL(removed.blobUrl);
    commitInventoryFiles((prev) => prev.filter((item) => item.id !== id));
    deleteInventoryRow(id).catch(() => {});
  }, [cancelInventoryWrite, commitInventoryFiles]);

  const syncInventoryGroup = useCallback((prefix: string, entries: IngestedFile[]) => {
    if (!inventoryReadyRef.current) return;
    const desiredIds = new Set(entries.map((entry) => entry.id));
    inventoryFilesRef.current
      .filter((item) => item.id.startsWith(prefix) && !desiredIds.has(item.id))
      .forEach((item) => dropInventoryFile(item.id));
    entries.forEach((entry) => persistInventoryFile(entry));
  }, [dropInventoryFile, persistInventoryFile]);

  useEffect(() => {
    let active = true;
    apiFetch("/api/session/current")
      .then((r) => r.json())
      .then(async (session: { id: string }) => {
        if (!active) return;
        setSessionId(session.id);
        sessionIdRef.current = session.id;

        const [docsRes, notesRes] = await Promise.all([
          apiFetch(`/api/session/${session.id}/documents`),
          apiFetch(`/api/session/${session.id}/notes`),
        ]);
        const docs: Array<{
          id: string; name: string; mimeType: string; size: number;
          wordCount: number; charCount: number; content: string | null; isText: boolean;
        }> = await docsRes.json();
        const { content: savedNotes }: { content: string } = await notesRes.json();

        if (!active) return;
        if (docs.length > 0) {
          setIngestedFiles(
            docs.map((d) => ({
              id: d.id,
              categoryId: "restored",
              name: d.name,
              mimeType: d.mimeType,
              size: d.size,
              content: d.content,
              dataUrl: null,
              blobUrl: null,
              status: d.isText ? ("ready" as const) : ("info" as const),
              wordCount: d.wordCount,
              charCount: d.charCount,
            }))
          );
        }
        if (savedNotes) setNotesState(savedNotes);

        try {
          const rows = await fetchInventoryRows();
          if (!active) return;
          const visibleRows = rows.filter((row) => !row.sessionId || row.sessionId === session.id);
          const records = visibleRows
            .map(inventoryRowToRecord)
            .filter((record): record is NonNullable<typeof record> => record !== null);
          const restoredFiles: IngestedFile[] = records.map((record) => ({
            ...record.file,
            dataUrl: null,
            blobUrl: null,
          }));
          commitInventoryFiles(() => restoredFiles);
          inventorySignaturesRef.current.clear();
          restoredFiles.forEach((file) => {
            inventorySignaturesRef.current.set(
              file.id,
              JSON.stringify(inventoryPayload(file, session.id)),
            );
          });

          const restoredInsights = records.flatMap((record) =>
            record.file.structured?.kind === "insight" ? [record.file.structured.card] : []
          );
          const restoredStyles = records.flatMap((record) =>
            record.file.structured?.kind === "style" ? [record.file.structured.card] : []
          );
          const restoredFrameworks = records.flatMap((record) =>
            record.file.structured?.kind === "frameworks" ? record.file.structured.ids : []
          );
          if (restoredInsights.length) setInsightCardsState(restoredInsights);
          if (restoredStyles.length) setPersonalStyleCardsState(restoredStyles);
          if (restoredFrameworks.length) setActiveFrameworkIds(restoredFrameworks);
        } catch {
          if (active) commitInventoryFiles(() => []);
        } finally {
          if (active) {
            inventoryReadyRef.current = true;
            setInventoryReady(true);
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [commitInventoryFiles]);

  // ── Auto-inventory: notes ─────────────────────────────────────────────────
  useEffect(() => {
    if (!inventoryReady) return;
    if (!notes.trim()) {
      dropInventoryFile("note-workspace");
      return;
    }
    const wc = notes.trim().split(/\s+/).length;
    syncInventoryGroup("note-", [{
      id: "note-workspace",
      categoryId: "notes",
      name: "Workspace Notes",
      mimeType: "text/plain",
      size: notes.length,
      content: notes,
      dataUrl: null,
      blobUrl: null,
      status: "ready",
      wordCount: wc,
      charCount: notes.length,
    }]);
  }, [notes, inventoryReady, dropInventoryFile, syncInventoryGroup]);

  // ── Auto-inventory: insight cards (Synthesize) ────────────────────────────
  useEffect(() => {
    if (!inventoryReady) return;
    syncInventoryGroup("insight-", insightCards.map((card) => {
      const content = `${card.title}\n\nLens: ${card.lens}\n\nFinding: ${card.finding}\n\nAction: ${card.action}\n\nTension: ${card.tension}`;
      return {
        id: `insight-${card.id}`,
        categoryId: "synthesis",
        name: `${card.lens}: ${card.title}`,
        mimeType: "text/plain",
        size: content.length,
        content,
        dataUrl: null,
        blobUrl: null,
        status: "ready" as const,
        wordCount: content.trim().split(/\s+/).length,
        charCount: content.length,
        structured: { kind: "insight" as const, card },
      };
    }));
  }, [insightCards, inventoryReady, syncInventoryGroup]);

  // ── Auto-inventory: personal style cards (Design) ─────────────────────────
  useEffect(() => {
    if (!inventoryReady) return;
    syncInventoryGroup("style-", personalStyleCards.map((card) => {
      const content = `${card.dimension}\n\n${card.recommendation}\n\nRationale: ${card.rationale}\n\nSignals: ${card.signals.join(", ")}`;
      return {
        id: `style-${card.id}`,
        categoryId: "design",
        name: `Style: ${card.dimension}`,
        mimeType: "text/plain",
        size: content.length,
        content,
        dataUrl: null,
        blobUrl: null,
        status: "ready" as const,
        wordCount: content.trim().split(/\s+/).length,
        charCount: content.length,
        structured: { kind: "style" as const, card },
      };
    }));
  }, [personalStyleCards, inventoryReady, syncInventoryGroup]);

  // ── Auto-inventory: active framework selections (Framework) ───────────────
  useEffect(() => {
    if (!inventoryReady) return;
    if (!activeFrameworkIds.length) {
      dropInventoryFile("frameworks-selection");
      return;
    }
    const content = `Active Frameworks:\n${activeFrameworkIds.join("\n")}`;
    syncInventoryGroup("frameworks-", [{
      id: "frameworks-selection",
      categoryId: "frameworks",
      name: "Active Frameworks",
      mimeType: "text/plain",
      size: content.length,
      content,
      dataUrl: null,
      blobUrl: null,
      status: "ready",
      wordCount: content.trim().split(/\s+/).length,
      charCount: content.length,
      structured: { kind: "frameworks", ids: activeFrameworkIds },
    }]);
  }, [activeFrameworkIds, inventoryReady, dropInventoryFile, syncInventoryGroup]);

  // ── Persist integration connections + scrape results to localStorage ─────────
  useEffect(() => {
    localStorage.setItem("startbox:connections", JSON.stringify(integrationConnections));
  }, [integrationConnections]);

  useEffect(() => {
    const toStore: Record<string, ScrapeResult> = {};
    Object.entries(scrapeResults).forEach(([k, v]) => {
      toStore[k] = {
        ...v,
        text: v.text.slice(0, 50000),
        truncated: v.text.length > 50000,
      };
    });
    localStorage.setItem("startbox:scrapes", JSON.stringify(toStore));
  }, [scrapeResults]);

  // ── Submit gate ──────────────────────────────────────────────────────────────
  const [submitCount, setSubmitCount] = useState(0);
  const triggerSubmit = useCallback(() => setSubmitCount((c) => c + 1), []);

  // ── Synthesis state — written by PipelineBridge, read by display panels ──────
  const [synthesisLoading, setSynthesisLoading] = useState(false);
  const [synthesisError, setSynthesisError] = useState<string | null>(null);
  const [synthesisStream, setSynthesisStream] = useState("");

  // ── Start a fresh session (clears current workspace) ────────────────────────
  const newSession = useCallback(async () => {
    const res = await apiFetch("/api/session/new", { method: "POST" });
    const session: { id: string } = await res.json();
    setSessionId(session.id);
    sessionIdRef.current = session.id;
    inventorySignaturesRef.current.clear();
    inventoryFilesRef.current.forEach((item) => {
      if (item.blobUrl) URL.revokeObjectURL(item.blobUrl);
    });
    ingestedFiles.forEach((item) => {
      if (item.blobUrl) URL.revokeObjectURL(item.blobUrl);
    });
    commitInventoryFiles(() => []);
    setIngestedFiles([]);
    setNotesState("");
    setIntegrationTextsState({});
    setIntegrationConnections([]);
    setInsightCardsState([]);
    setPersonalStyleCardsState([]);
    setEcosystemScoresState({});
    setTopPriorityLensState(null);
    setDesignSignalState(null);
    setInventorySortModeState(null);
    setScrapeResultsState({});
    localStorage.removeItem("startbox:connections");
    localStorage.removeItem("startbox:scrapes");
  }, [commitInventoryFiles, ingestedFiles]);

  const addFile = useCallback((file: IngestedFile) => {
    setIngestedFiles((prev) => {
      const exists = prev.find((f) => f.id === file.id);
      if (exists) return prev.map((f) => (f.id === file.id ? file : f));
      return [...prev, file];
    });
    if (file.status === "ready" || file.status === "info") {
      persistInventoryFile(file);
    }
    setSessionId((sid) => {
      if (sid) {
        apiFetch(`/api/session/${sid}/documents/${file.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: file.name,
            mimeType: file.mimeType,
            size: file.size,
            wordCount: file.wordCount,
            charCount: file.charCount,
            content: file.content,
            isText: file.status === "ready" && !!file.content && file.wordCount > 0,
          }),
        }).catch(() => {});
      }
      return sid;
    });
  }, [persistInventoryFile]);

  const removeFile = useCallback((id: string) => {
    const removed = ingestedFiles.find((f) => f.id === id);
    if (removed?.blobUrl) URL.revokeObjectURL(removed.blobUrl);
    setIngestedFiles((prev) => prev.filter((f) => f.id !== id));
    dropInventoryFile(id);
    setSessionId((sid) => {
      if (sid) {
        apiFetch(`/api/session/${sid}/documents/${id}`, { method: "DELETE" }).catch(() => {});
      }
      return sid;
    });
  }, [dropInventoryFile, ingestedFiles]);

  const setNotes = useCallback((value: string) => {
    setNotesState(value);
    if (notesDebounceRef.current) clearTimeout(notesDebounceRef.current);
    notesDebounceRef.current = setTimeout(() => {
      setSessionId((sid) => {
        if (sid) {
          apiFetch(`/api/session/${sid}/notes`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ content: value }),
          }).catch(() => {});
        }
        return sid;
      });
    }, 1500);
  }, []);

  const setIntegrationText = useCallback((id: string, text: string) => {
    setIntegrationTextsState((prev) => ({ ...prev, [id]: text }));
  }, []);

  const addIntegrationConnection = useCallback((conn: IntegrationConnection) => {
    setIntegrationConnections((prev) => [...prev, conn]);
  }, []);

  const removeIntegrationConnection = useCallback((id: string) => {
    setIntegrationConnections((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const setScrapeResult = useCallback((connId: string, result: ScrapeResult) => {
    setScrapeResultsState((prev) => ({ ...prev, [connId]: result }));
  }, []);

  const clearScrapeResult = useCallback((connId: string) => {
    setScrapeResultsState((prev) => {
      const next = { ...prev };
      delete next[connId];
      return next;
    });
  }, []);

  const toggleFrameworkFilter = useCallback((id: string) => {
    setActiveFrameworkIds((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
    );
  }, []);

  const setActiveFrameworkIdsBulk = useCallback((ids: string[]) => {
    setActiveFrameworkIds(ids);
  }, []);

  const setInsightCards = useCallback((cards: InsightCard[]) => setInsightCardsState(cards), []);
  const setPersonalStyleCards = useCallback((cards: PersonalStyleCard[]) => setPersonalStyleCardsState(cards), []);
  const setInventorySortMode = useCallback((mode: InventorySortMode | null) => setInventorySortModeState(mode), []);
  const addToInventory = useCallback((file: IngestedFile) => {
    persistInventoryFile(file);
  }, [persistInventoryFile]);
  const removeFromInventory = useCallback((id: string) => {
    dropInventoryFile(id);
  }, [dropInventoryFile]);
  const setLocation = useCallback((loc: GeoLocation | null) => setLocationState(loc), []);
  const setEcosystemScore = useCallback((key: string, value: number) => {
    setEcosystemScoresState((prev) => ({ ...prev, [key]: value }));
  }, []);
  const setTopPriorityLens = useCallback((lens: string | null) => setTopPriorityLensState(lens), []);
  const setDesignSignal = useCallback((signal: string | null) => setDesignSignalState(signal), []);

  // ── Document Store: full content per file, every line kept ──────────────────
  const documentEntries = useMemo((): DocumentEntry[] =>
    ingestedFiles
      .filter((f) => f.status === "ready" || f.status === "info")
      .map((f) => ({
        id: f.id,
        name: f.name,
        ext: f.name.split(".").pop()?.toLowerCase() || "",
        mimeType: f.mimeType,
        size: f.size,
        wordCount: f.wordCount,
        charCount: f.charCount,
        content: f.content || "",
        isText: f.status === "ready" && !!f.content && f.wordCount > 0,
      })),
    [ingestedFiles]
  );

  // Full corpus — every line of every file, no truncation, no chunking
  const documentCorpus = useMemo((): string =>
    documentEntries
      .filter((e) => e.content)
      .map((e) => `=== ${e.name} ===\n${e.content}`)
      .join("\n\n"),
    [documentEntries]
  );

  // brainstormText feeds Integrations; fullText feeds Framework
  const brainstormText = [documentCorpus, notes.trim()].filter(Boolean).join("\n\n");

  const integrationParts = Object.entries(integrationTexts)
    .filter(([, t]) => t.trim())
    .map(([id, t]) => `=== Live: ${id} ===\n${t}`)
    .join("\n\n");

  const locationPart = location
    ? `=== Workspace Location ===\n${location.display} (lat: ${location.lat.toFixed(4)}, lng: ${location.lng.toFixed(4)})`
    : "";

  // ── Integration connections → structured payload + text block ───────────────
  const integrationConnectionsPayload = useMemo(() => {
    const hyperlinks = integrationConnections
      .filter((c) => c.type === "hyperlink")
      .map((c) => ({ label: c.label, url: c.url ?? "" }));
    const apis = integrationConnections
      .filter((c) => c.type === "api")
      .map((c) => ({ label: c.label }));
    const databases = integrationConnections
      .filter((c) => c.type === "database")
      .map((c) => ({ label: c.label }));
    return { hyperlinks, apis, databases, totalCount: integrationConnections.length };
  }, [integrationConnections]);

  const connectionsPart = useMemo(() => {
    const lines: string[] = [];
    if (integrationConnectionsPayload.hyperlinks.length) {
      lines.push("=== Connected URLs ===");
      integrationConnectionsPayload.hyperlinks.forEach((h) =>
        lines.push(`${h.label}: ${h.url}`)
      );
    }
    if (integrationConnectionsPayload.apis.length) {
      lines.push("=== Connected APIs ===");
      integrationConnectionsPayload.apis.forEach((a) =>
        lines.push(`${a.label} (connection details withheld)`)
      );
    }
    if (integrationConnectionsPayload.databases.length) {
      lines.push("=== Connected Databases ===");
      integrationConnectionsPayload.databases.forEach((d) =>
        lines.push(
          `${d.label} (connection details withheld)`
        )
      );
    }
    return lines.join("\n");
  }, [integrationConnectionsPayload]);

  const fullText = [brainstormText, integrationParts, connectionsPart, locationPart].filter(Boolean).join("\n\n");
  const wc = (t: string) => t.trim() ? t.trim().split(/\s+/).length : 0;

  // ── Auto-analyze new hyperlinks (cost/minimal API call version) ──────────────
  // Tracks which (url, brainstormText) have been analyzed to avoid redundant API calls.
  const analyzedLinksRef = useRef(new Set<string>());

  useEffect(() => {
    const urlConns = integrationConnections.filter((c) => c.type === "hyperlink" && c.url);
    urlConns.forEach((conn) => {
      if (!scrapeResults[conn.id] || scrapeResults[conn.id].status !== "done") return;
      const textSnapshot = brainstormText.slice(0, 200);
      const pairKey = `${conn.url}|${textSnapshot}`;
      if (analyzedLinksRef.current.has(pairKey)) return;
      analyzedLinksRef.current.add(pairKey);
      if (!brainstormText.trim()) return;
      const buildSearchTerms = (text: string) => {
        const stopWords = new Set(["the","of","and","a","to","in","is","it","for","on","with","as","by","at","an","be","this"]);
        return text.replace(/[^\w\s]/g, "").split(/\s+/).map((w) => w.toLowerCase()).filter((w) => w && !stopWords.has(w)).slice(0, 8);
      };
      const terms = buildSearchTerms(brainstormText);
      apiFetch("/api/search-resources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: conn.url, terms }),
      })
        .then((r) => r.json())
        .then((data) => {
          if (data?.items && Array.isArray(data.items)) {
            data.items.slice(0, 6).forEach((item: { id: string; title: string; creator?: string; description?: string; url?: string }) => {
              const content = [item.title, item.creator, item.description, item.url].filter(Boolean).join("\n");
              addToInventory({
                id: `matched-resource-${item.id}`,
                categoryId: "matched",
                name: item.title,
                mimeType: "text/plain",
                size: content.length,
                content,
                dataUrl: null,
                blobUrl: null,
                status: "ready",
                wordCount: content.split(/\s+/).length,
                charCount: content.length,
              });
            });
          }
        })
        .catch(() => {});
    });
  }, [integrationConnections, scrapeResults, brainstormText, addToInventory]);

  return (
    <WorkspaceContext.Provider value={{
      ingestedFiles, addFile, removeFile,
      notes, setNotes,
      integrationTexts, setIntegrationText,
      integrationConnections, addIntegrationConnection, removeIntegrationConnection,
      scrapeResults, setScrapeResult, clearScrapeResult,
      activeFrameworkIds, toggleFrameworkFilter,
      setActiveFrameworkIds: setActiveFrameworkIdsBulk,
      documentEntries, documentCorpus,
      brainstormText, fullText,
      brainstormWordCount: wc(brainstormText),
      integrationWordCount: wc(integrationParts),
      integrationConnectionsPayload,
      insightCards, setInsightCards,
      personalStyleCards, setPersonalStyleCards,
      inventorySortMode, setInventorySortMode,
      inventoryFiles, addToInventory, removeFromInventory,
      location, setLocation,
      ecosystemScores, setEcosystemScore,
      topPriorityLens, setTopPriorityLens,
      designSignal, setDesignSignal,
      sessionId, newSession,
      submitCount, triggerSubmit,
      synthesisLoading, setSynthesisLoading,
      synthesisError, setSynthesisError,
      synthesisStream, setSynthesisStream,
    }}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  return useContext(WorkspaceContext);
}

// ── Helpers ─────────────────────────────────────────────────────────────

function fmtSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

function readAsText(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = (e) => res(e.target!.result as string);
    r.onerror = rej;
    r.readAsText(file);
  });
}

function readAsDataURL(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = (e) => res(e.target!.result as string);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

function readAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = (e) => res(e.target!.result as ArrayBuffer);
    r.onerror = rej;
    r.readAsArrayBuffer(file);
  });
}

function textResult(content: string): ExtractResult {
  const wc = content.trim() ? content.trim().split(/\s+/).length : 0;
  return { content, dataUrl: null, blobUrl: null, status: "ready", wordCount: wc, charCount: content.length };
}

function metaResult(file: File, extra = ""): ExtractResult {
  const content = [
    `File: ${file.name}`,
    `Type: ${file.type || "unknown"}`,
    `Size: ${fmtSize(file.size)}`,
    extra,
    `\nRegistered in workspace — available to all panels.`,
  ].filter(Boolean).join("\n");
  return { content, dataUrl: null, blobUrl: null, status: "info", wordCount: content.split(/\s+/).length, charCount: content.length };
}

function stripXml(xml: string): string {
  return xml.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
}

interface ExtractResult {
  content: string | null;
  dataUrl: string | null;
  blobUrl: string | null;
  status: IngestedFile["status"];
  wordCount: number;
  charCount: number;
}

// ── Main extractor ───────────────────────────────────────────────────────────

export async function extractFileContent(file: File): Promise<ExtractResult> {
  const name = file.name;
  const nameLower = name.toLowerCase();
  const mime = file.type || "";
  const ext = nameLower.split(".").pop() || "";

  // ── 1. Plain text & code ─────────────────────────────────────────────────
  const TEXT_EXTS = new Set([
    "txt","csv","tsv","json","jsonl","ndjson","geojson","xml","yaml","yml","toml","ini","cfg","conf","env",
    "md","markdown","mdx","rst","tex","latex","html","htm","xhtml","css","scss","sass","less","styl",
    "js","cjs","mjs","jsx","ts","tsx","mts","cts","d.ts",
    "py","pyw","ipynb","rb","rake","gemfile","go","rs","java","kt","kts","swift","dart","cs","cpp","cc","cxx","c","h","hpp",
    "php","lua","pl","pm","r","rmd","m","jl","ex","exs","erl","hrl","clj","cljs","hs","elm","ml","mli","fs","fsx","fsi",
    "vue","svelte","astro","qwik","jsx","tsx",
    "sql","psql","mysql","sqlite","graphql","gql","proto","tf","tfvars","hcl","bicep","pulumi",
    "sh","bash","zsh","fish","ps1","psm1","psd1","bat","cmd","vbs","applescript","scpt",
    "makefile","cmake","gradle","build","pom","sbt","cargo","lock","mod","sum",
    "dockerfile","containerfile","vagrantfile","procfile","brewfile","rakefile",
    "gitignore","gitattributes","gitmodules","dockerignore","npmrc","nvmrc","yarnrc",
    "editorconfig","prettierrc","eslintrc","babelrc","browserslistrc","stylelintrc","jest","vitest",
    "log","diff","patch","ics","vcf","pgp","asc","pem","crt","key","pub",
    "srt","vtt","ass","ssa","sub","lrc","ttml",
    "obj","stl","ply","gltf","off","wrl","vrml",
    "glsl","hlsl","vert","frag","geom","comp","wgsl","metal","spirv",
    "wasm","wat",
    "svg","eps","ai",
    "rtf",
  ]);

  const TEXT_MIMES = new Set([
    "application/json","application/ld+json","application/geo+json","application/xml",
    "application/javascript","application/typescript","application/x-yaml","application/yaml",
    "application/x-sh","application/x-python","application/x-ruby","application/x-perl",
    "application/x-httpd-php","application/x-lua","application/graphql","application/wasm",
    "image/svg+xml",
  ]);

  const isText = mime.startsWith("text/") || TEXT_MIMES.has(mime) || TEXT_EXTS.has(ext);

  if (isText) {
    try {
      const content = await readAsText(file);
      return textResult(content);
    } catch {
      return metaResult(file, "Could not read text content.");
    }
  }

  // ── 2. Images ──────────────────────────────────────────────────────────
  const IMAGE_EXTS = new Set(["png","jpg","jpeg","gif","webp","bmp","tiff","tif","avif","ico","heic","heif","raw","cr2","nef","arw","dng"]);
  if (mime.startsWith("image/") || IMAGE_EXTS.has(ext)) {
    try {
      const dataUrl = await readAsDataURL(file);
      return { content: null, dataUrl, blobUrl: null, status: "ready", wordCount: 0, charCount: 0 };
    } catch {
      return metaResult(file, "Could not load image.");
    }
  }

  // ── 3. Video ───────────────────────────────────────────────────────────
  const VIDEO_EXTS = new Set(["mp4","mov","avi","webm","mkv","m4v","flv","wmv","ogv","3gp","3g2","ts","mts","m2ts","vob","divx","f4v","rm","rmvb"]);
  if (mime.startsWith("video/") || VIDEO_EXTS.has(ext)) {
    const blobUrl = URL.createObjectURL(file);
    return { content: null, dataUrl: null, blobUrl, status: "ready", wordCount: 0, charCount: 0 };
  }

  // ── 4. Audio ───────────────────────────────────────────────────────────
  const AUDIO_EXTS = new Set(["mp3","wav","ogg","m4a","flac","aac","opus","wma","aiff","aif","caf","mid","midi","amr","ape","ra","ac3","dts"]);
  if (mime.startsWith("audio/") || AUDIO_EXTS.has(ext)) {
    const blobUrl = URL.createObjectURL(file);
    return { content: null, dataUrl: null, blobUrl, status: "ready", wordCount: 0, charCount: 0 };
  }

  // ── 5. PDF ─────────────────────────────────────────────────────────────
  if (mime === "application/pdf" || ext === "pdf") {
    try {
      const buf = await readAsArrayBuffer(file);
      const pdfjsLib = await import("pdfjs-dist");
      pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url
      ).href;
      const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
      const parts: string[] = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const tc = await page.getTextContent();
        const pageText = (tc.items as Array<{ str?: string; hasEOL?: boolean }>)
          .map((item) => (item.str || "") + (item.hasEOL ? "\n" : " "))
          .join("");
        if (pageText.trim()) parts.push(`--- Page ${i} ---\n${pageText.trim()}`);
      }
      return textResult(parts.join("\n\n") || `PDF: ${file.name}\n${pdf.numPages} pages — no extractable text (may be scanned).`);
    } catch (e) {
      return metaResult(file, `PDF registered — extraction note: ${String(e).slice(0, 80)}`);
    }
  }

  // ── 6. DOCX ────────────────────────────────────────────────────────────
  if (mime.includes("wordprocessingml") || ext === "docx") {
    try {
      const buf = await readAsArrayBuffer(file);
      const mammoth = await import("mammoth");
      const result = await (mammoth as unknown as { extractRawText: (opts: { arrayBuffer: ArrayBuffer }) => Promise<{ value: string }> })
        .extractRawText({ arrayBuffer: buf });
      return textResult(result.value);
    } catch (e) {
      return metaResult(file, `DOCX registered — extraction note: ${String(e).slice(0, 80)}`);
    }
  }

  // ── 7. XLSX / XLS / XLSM / ODS (spreadsheets) ───────────────────────────
  const SHEET_EXTS = new Set(["xlsx","xls","xlsm","xlsb","ods","numbers"]);
  if (mime.includes("spreadsheetml") || mime.includes("ms-excel") || SHEET_EXTS.has(ext)) {
    try {
      const buf = await readAsArrayBuffer(file);
      const XLSX = await import("xlsx");
      const wb = XLSX.read(buf, { type: "array" });
      const parts: string[] = [];
      for (const sheetName of wb.SheetNames) {
        const ws = wb.Sheets[sheetName];
        const csv = XLSX.utils.sheet_to_csv(ws, { blankrows: false });
        if (csv.trim()) parts.push(`=== Sheet: ${sheetName} ===\n${csv}`);
      }
      return textResult(parts.join("\n\n") || `Spreadsheet: ${file.name}\nSheets: ${wb.SheetNames.join(", ")}`);
    } catch (e) {
      return metaResult(file, `Spreadsheet registered — extraction note: ${String(e).slice(0, 80)}`);
    }
  }

  // ── 8. PPTX ─────────────────────────────────────────────────────────────
  if (mime.includes("presentationml") || ext === "pptx") {
    try {
      const buf = await readAsArrayBuffer(file);
      const JSZip = (await import("jszip")).default;
      const zip = await JSZip.loadAsync(buf);
      const slideFiles = Object.keys(zip.files)
        .filter((f) => /^ppt\/slides\/slide\d+\.xml$/i.test(f))
        .sort((a, b) => {
          const na = parseInt(a.match(/\d+/)?.[0] || "0");
          const nb = parseInt(b.match(/\d+/)?.[0] || "0");
          return na - nb;
        });
      const parts: string[] = [];
      for (let i = 0; i < slideFiles.length; i++) {
        const xml = await zip.files[slideFiles[i]].async("text");
        const text = stripXml(xml);
        if (text) parts.push(`--- Slide ${i + 1} ---\n${text}`);
      }
      return textResult(parts.join("\n\n") || `Presentation: ${file.name}\n${slideFiles.length} slides.`);
    } catch (e) {
      return metaResult(file, `PPTX registered — extraction note: ${String(e).slice(0, 80)}`);
    }
  }

  // ── 9. ODT / ODS / ODP / ODF ────────────────────────────────────────────
  if (["odt","odp","odg","odf","fodt","fodp"].includes(ext)) {
    try {
      const buf = await readAsArrayBuffer(file);
      const JSZip = (await import("jszip")).default;
      const zip = await JSZip.loadAsync(buf);
      const contentFile = zip.files["content.xml"];
      if (!contentFile) return metaResult(file, "OpenDocument file — no content.xml found.");
      const xml = await contentFile.async("text");
      return textResult(stripXml(xml));
    } catch (e) {
      return metaResult(file, `ODT registered — extraction note: ${String(e).slice(0, 80)}`);
    }
  }

  // ── 10. EPUB ────────────────────────────────────────────────────────────
  if (ext === "epub") {
    try {
      const buf = await readAsArrayBuffer(file);
      const JSZip = (await import("jszip")).default;
      const zip = await JSZip.loadAsync(buf);
      const htmlKeys = Object.keys(zip.files)
        .filter((f) => /\.(html|htm|xhtml)$/i.test(f) && !zip.files[f].dir)
        .sort();
      const parts: string[] = [];
      for (const key of htmlKeys) {
        const html = await zip.files[key].async("text");
        const text = stripXml(html);
        if (text.length > 50) parts.push(text);
      }
      return textResult(parts.join("\n\n") || `EPUB: ${file.name}`);
    } catch (e) {
      return metaResult(file, `EPUB registered — extraction note: ${String(e).slice(0, 80)}`);
    }
  }

  // ── 11. Pages / Keynote / Numbers (Apple) ───────────────────────────────
  if (["pages","key"].includes(ext)) {
    try {
      const buf = await readAsArrayBuffer(file);
      const JSZip = (await import("jszip")).default;
      const zip = await JSZip.loadAsync(buf);
      const indexFile = zip.files["index.xml"] || zip.files["document.xml"];
      if (indexFile) {
        const xml = await indexFile.async("text");
        return textResult(stripXml(xml));
      }
      return metaResult(file, "Apple iWork file registered.");
    } catch {
      return metaResult(file, "Apple iWork file registered.");
    }
  }

  // ── 12. ZIP / Archives — list contents ─────────────────────────────────
  const ARCHIVE_EXTS = new Set(["zip","jar","apk","ipa","crx","xpi","war","ear"]);
  if (mime.includes("zip") || mime.includes("java-archive") || ARCHIVE_EXTS.has(ext)) {
    try {
      const buf = await readAsArrayBuffer(file);
      const JSZip = (await import("jszip")).default;
      const zip = await JSZip.loadAsync(buf);
      const files = Object.keys(zip.files).filter((f) => !zip.files[f].dir).sort();
      const content = `Archive: ${file.name}\n${files.length} files\n\n${files.map((f) => `  ${f}`).join("\n")}`;
      return textResult(content);
    } catch {
      return metaResult(file, "Archive file registered.");
    }
  }

  // ── 13. 3D files ───────────────────────────────────────────────────────
  // OBJ, STL, GLTF (JSON) are caught above as text. Binary 3D:
  const THREED_BINARY = new Set(["glb","fbx","blend","3ds","dae","max","c4d","ma","mb","abc","usd","usda","usdc","usdz","x3d","ifc","step","stp","iges","igs","3mf","amf"]);
  if (THREED_BINARY.has(ext)) {
    return metaResult(file, `3D asset (${ext.toUpperCase()}) — geometry and material data registered.`);
  }

  // ── 14. Fonts ──────────────────────────────────────────────────────────
  if (["ttf","otf","woff","woff2","eot","pfb","pfm"].includes(ext)) {
    const blobUrl = URL.createObjectURL(file);
    const content = `Font: ${file.name}\nFormat: ${ext.toUpperCase()}\nSize: ${fmtSize(file.size)}\n\nFont asset registered in workspace.`;
    return { content, dataUrl: null, blobUrl, status: "info", wordCount: content.split(/\s+/).length, charCount: content.length };
  }

  // ── 15. Design / vector / CAD ──────────────────────────────────────────
  if (["psd","psb","ai","indd","fig","sketch","xd","afdesign","afpub","afphoto","cdr","dwg","dxf","skp","rhino","3dm"].includes(ext)) {
    return metaResult(file, `Design file (${ext.toUpperCase()}) — registered in workspace.`);
  }

  // ── 16. Data / scientific ─────────────────────────────────────────────
  if (["hdf5","h5","nc","netcdf","mat","sav","dta","rdata","rds","parquet","avro","orc","arrow","feather","pkl","pickle","npy","npz"].includes(ext)) {
    return metaResult(file, `Scientific/data file (${ext.toUpperCase()}) — registered in workspace.`);
  }

  // ── 17. Database files ────────────────────────────────────────────────
  if (["db","sqlite","sqlite3","mdb","accdb","dbf","frm","myd","ibd"].includes(ext)) {
    return metaResult(file, `Database file (${ext.toUpperCase()}) — registered in workspace.`);
  }

  // ── 18. Executable / system ───────────────────────────────────────────
  if (["exe","dll","so","dylib","app","dmg","pkg","msi","deb","rpm","snap","flatpak","appimage"].includes(ext)) {
    return metaResult(file, `Executable/system file (${ext.toUpperCase()}) — registered in workspace.`);
  }

  // ── 19. Everything else — always registered, never a warning ─────────
  return metaResult(file);
}

