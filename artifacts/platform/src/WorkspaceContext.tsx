import { createContext, useContext, useState, useCallback, ReactNode } from "react";

export interface IngestedFile {
  id: string;
  categoryId: string;
  name: string;
  mimeType: string;
  size: number;
  content: string | null;
  dataUrl: string | null;
  blobUrl: string | null;
  status: "processing" | "ready" | "unsupported";
  wordCount: number;
  charCount: number;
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
  brainstormText: string;
  fullText: string;
  brainstormWordCount: number;
  integrationWordCount: number;
}

const WorkspaceContext = createContext<WorkspaceContextValue>({
  ingestedFiles: [],
  addFile: () => {},
  removeFile: () => {},
  notes: "",
  setNotes: () => {},
  integrationTexts: {},
  setIntegrationText: () => {},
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
  brainstormText: "",
  fullText: "",
  brainstormWordCount: 0,
  integrationWordCount: 0,
});

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [ingestedFiles, setIngestedFiles] = useState<IngestedFile[]>([]);
  const [notes, setNotes] = useState<string>("");
  const [integrationTexts, setIntegrationTextsState] = useState<Record<string, string>>({});
  const [activeFrameworkIds, setActiveFrameworkIds] = useState<string[]>([]);
  const [insightCards, setInsightCardsState] = useState<InsightCard[]>([]);
  const [personalStyleCards, setPersonalStyleCardsState] = useState<PersonalStyleCard[]>([]);
  const [inventorySortMode, setInventorySortModeState] = useState<InventorySortMode | null>(null);
  const [inventoryFiles, setInventoryFiles] = useState<IngestedFile[]>([]);
  const [location, setLocationState] = useState<GeoLocation | null>(null);

  const addFile = useCallback((file: IngestedFile) => {
    setIngestedFiles((prev) => {
      const exists = prev.find((f) => f.id === file.id);
      if (exists) return prev.map((f) => (f.id === file.id ? file : f));
      return [...prev, file];
    });
  }, []);

  const removeFile = useCallback((id: string) => {
    setIngestedFiles((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const setIntegrationText = useCallback((id: string, text: string) => {
    setIntegrationTextsState((prev) => ({ ...prev, [id]: text }));
  }, []);

  const toggleFrameworkFilter = useCallback((id: string) => {
    setActiveFrameworkIds((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
    );
  }, []);

  const setActiveFrameworkIdsBulk = useCallback((ids: string[]) => {
    setActiveFrameworkIds(ids);
  }, []);

  const setInsightCards = useCallback((cards: InsightCard[]) => {
    setInsightCardsState(cards);
  }, []);

  const setPersonalStyleCards = useCallback((cards: PersonalStyleCard[]) => {
    setPersonalStyleCardsState(cards);
  }, []);

  const setInventorySortMode = useCallback((mode: InventorySortMode | null) => {
    setInventorySortModeState(mode);
  }, []);

  const addToInventory = useCallback((file: IngestedFile) => {
    setInventoryFiles((prev) => {
      if (prev.find((f) => f.id === file.id)) return prev;
      return [...prev, file];
    });
  }, []);

  const removeFromInventory = useCallback((id: string) => {
    setInventoryFiles((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const setLocation = useCallback((loc: GeoLocation | null) => {
    setLocationState(loc);
  }, []);

  const fileParts = ingestedFiles
    .filter((f) => f.content)
    .map((f) => `=== ${f.name} ===\n${f.content}`)
    .join("\n\n");
  const brainstormText = [fileParts, notes.trim()].filter(Boolean).join("\n\n");

  const integrationParts = Object.entries(integrationTexts)
    .filter(([, t]) => t.trim())
    .map(([id, t]) => `=== Live: ${id} ===\n${t}`)
    .join("\n\n");

  const locationPart = location
    ? `=== Workspace Location ===\n${location.display} (lat: ${location.lat.toFixed(4)}, lng: ${location.lng.toFixed(4)})`
    : "";

  const fullText = [brainstormText, integrationParts, locationPart].filter(Boolean).join("\n\n");

  const wordCount = (text: string) =>
    text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <WorkspaceContext.Provider
      value={{
        ingestedFiles,
        addFile,
        removeFile,
        notes,
        setNotes,
        integrationTexts,
        setIntegrationText,
        activeFrameworkIds,
        toggleFrameworkFilter,
        brainstormText,
        fullText,
        brainstormWordCount: wordCount(brainstormText),
        integrationWordCount: wordCount(integrationParts),
        insightCards,
        setInsightCards,
        personalStyleCards,
        setPersonalStyleCards,
        inventorySortMode,
        setInventorySortMode,
        inventoryFiles,
        addToInventory,
        removeFromInventory,
        location,
        setLocation,
        setActiveFrameworkIds: setActiveFrameworkIdsBulk,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  return useContext(WorkspaceContext);
}

export async function extractFileContent(
  file: File
): Promise<{ content: string | null; dataUrl: string | null; blobUrl: string | null; status: IngestedFile["status"]; wordCount: number; charCount: number }> {
  const textExtensions =
    /\.(txt|csv|tsv|json|xml|yaml|yml|toml|ini|cfg|conf|md|markdown|rst|tex|html|htm|css|scss|sass|js|jsx|ts|tsx|py|rb|go|rs|java|cpp|c|h|cs|php|swift|kt|dart|sql|sh|bash|zsh|fish|ps1|bat|r|m|pl|lua|ex|exs|erl|clj|hs|elm|ml|fs|vue|svelte|graphql|proto|tf|hcl)$/i;

  const isText =
    file.type.startsWith("text/") ||
    [
      "application/json",
      "application/xml",
      "application/javascript",
      "application/typescript",
      "application/x-yaml",
      "application/yaml",
      "application/x-sh",
      "application/x-python",
    ].includes(file.type) ||
    textExtensions.test(file.name);

  const isImage = file.type.startsWith("image/");
  const isVideo = file.type.startsWith("video/");
  const isAudio = file.type.startsWith("audio/");

  if (isText) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target && e.target.result ? (e.target.result as string) : null;
        const charCount = content ? content.length : 0;
        const wordCount = content && content.trim() ? content.trim().split(/\s+/).length : 0;
        resolve({ content, dataUrl: null, blobUrl: null, status: "ready", wordCount, charCount });
      };
      reader.onerror = () => resolve({ content: null, dataUrl: null, blobUrl: null, status: "unsupported", wordCount: 0, charCount: 0 });
      reader.readAsText(file);
    });
  }

  if (isImage) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target && e.target.result ? (e.target.result as string) : null;
        resolve({ content: null, dataUrl, blobUrl: null, status: "ready", wordCount: 0, charCount: 0 });
      };
      reader.onerror = () => resolve({ content: null, dataUrl: null, blobUrl: null, status: "unsupported", wordCount: 0, charCount: 0 });
      reader.readAsDataURL(file);
    });
  }

  if (isVideo || isAudio) {
    const blobUrl = URL.createObjectURL(file);
    return { content: null, dataUrl: null, blobUrl, status: "ready", wordCount: 0, charCount: 0 };
  }

  return { content: null, dataUrl: null, blobUrl: null, status: "unsupported", wordCount: 0, charCount: 0 };
}
