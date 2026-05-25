import { createContext, useContext, useState, useCallback, ReactNode } from "react";

export interface IngestedFile {
  id: string;
  categoryId: string;
  name: string;
  mimeType: string;
  size: number;
  content: string | null;
  dataUrl: string | null;
  status: "processing" | "ready" | "unsupported";
}

export interface InsightCard {
  id: string;
  title: string;
  lens: string;
  finding: string;
  action: string;
  tension: string;
}

export interface DesignPalette {
  name: string;
  hex: string;
  usage: string;
}

export interface DesignDirection {
  wireframes: { layout: string; hierarchy: string; grid: string; principles: string[] };
  styleGuide: { palette: DesignPalette[]; typography: string; tone: string; motifs: string };
  components: { philosophy: string; patterns: string[]; principles: string[] };
  prototypes: { interactions: string; flow: string; principles: string[] };
  userFlows: { journey: string; touchpoints: string[]; principles: string[] };
}

interface WorkspaceContextValue {
  // Brainstorm
  ingestedFiles: IngestedFile[];
  addFile: (file: IngestedFile) => void;
  removeFile: (id: string) => void;
  notes: string;
  setNotes: (notes: string) => void;
  // Integrations — live
  integrationTexts: Record<string, string>;
  setIntegrationText: (id: string, text: string) => void;
  // Framework
  activeFrameworkIds: string[];
  toggleFrameworkFilter: (id: string) => void;
  setActiveFrameworkIds: (ids: string[]) => void;
  // Synthesis output
  insightCards: InsightCard[];
  setInsightCards: (cards: InsightCard[]) => void;
  // Design direction
  designDirection: DesignDirection | null;
  setDesignDirection: (d: DesignDirection | null) => void;
  // Derived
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
  designDirection: null,
  setDesignDirection: () => {},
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
  const [designDirection, setDesignDirectionState] = useState<DesignDirection | null>(null);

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

  const setDesignDirection = useCallback((d: DesignDirection | null) => {
    setDesignDirectionState(d);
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

  const fullText = [brainstormText, integrationParts].filter(Boolean).join("\n\n");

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
        designDirection,
        setDesignDirection,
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
): Promise<{ content: string | null; dataUrl: string | null; status: IngestedFile["status"] }> {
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

  if (isText) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) =>
        resolve({ content: (e.target?.result as string) ?? null, dataUrl: null, status: "ready" });
      reader.onerror = () => resolve({ content: null, dataUrl: null, status: "unsupported" });
      reader.readAsText(file);
    });
  }

  if (isImage) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) =>
        resolve({ content: null, dataUrl: (e.target?.result as string) ?? null, status: "ready" });
      reader.onerror = () => resolve({ content: null, dataUrl: null, status: "unsupported" });
      reader.readAsDataURL(file);
    });
  }

  return { content: null, dataUrl: null, status: "unsupported" };
}
