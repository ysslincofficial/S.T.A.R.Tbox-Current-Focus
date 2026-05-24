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

interface WorkspaceContextValue {
  ingestedFiles: IngestedFile[];
  addFile: (file: IngestedFile) => void;
  removeFile: (id: string) => void;
  notes: string;
  setNotes: (notes: string) => void;
  fullText: string;
  activeFrameworkIds: string[];
  toggleFrameworkFilter: (id: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue>({
  ingestedFiles: [],
  addFile: () => {},
  removeFile: () => {},
  notes: "",
  setNotes: () => {},
  fullText: "",
  activeFrameworkIds: [],
  toggleFrameworkFilter: () => {},
});

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [ingestedFiles, setIngestedFiles] = useState<IngestedFile[]>([]);
  const [activeFrameworkIds, setActiveFrameworkIds] = useState<string[]>([]);
  const [notes, setNotes] = useState<string>("");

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

  const toggleFrameworkFilter = useCallback((id: string) => {
    setActiveFrameworkIds((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
    );
  }, []);

  const fileParts = ingestedFiles
    .filter((f) => f.content)
    .map((f) => `=== ${f.name} ===\n${f.content}`)
    .join("\n\n");

  const fullText = [fileParts, notes.trim()].filter(Boolean).join("\n\n");

  return (
    <WorkspaceContext.Provider value={{ ingestedFiles, addFile, removeFile, notes, setNotes, fullText, activeFrameworkIds, toggleFrameworkFilter }}>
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
