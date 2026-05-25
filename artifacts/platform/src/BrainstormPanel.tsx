import { useState, useRef, useCallback, useId } from "react";
import {
  ChevronDown, ChevronRight, X, Upload,
  FileText, PenLine, CheckCircle2, Loader2, PackagePlus, Info,
} from "lucide-react";
import { useWorkspace, extractFileContent, type IngestedFile } from "./WorkspaceContext";

export interface BrainstormCategory {
  id: string;
  label: string;
  type: "files" | "notes";
  description: string;
}

export const BRAINSTORM_CATEGORIES: BrainstormCategory[] = [
  {
    id: "files",
    label: "Files",
    type: "files",
    description: "Drop any file — documents, images, video, audio, data, code, 3D, design, archives. Every byte registered.",
  },
  {
    id: "notes",
    label: "Notes",
    type: "notes",
    description: "Type or paste any text directly into the workspace.",
  },
];

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

function CsvTable({ content }: { content: string }) {
  const lines = content.split("\n").filter((l) => l.trim());
  const allRows = lines.map((l) => l.split(",").map((c) => c.trim().replace(/^"|"$/g, "")));
  const header = allRows[0] || [];
  const body = allRows.slice(1, 201);
  const totalRows = lines.length - 1;

  return (
    <div>
      <div className="overflow-auto max-h-72 border border-gray-200 rounded text-[10px]">
        <table className="w-full border-collapse">
          <thead className="bg-gray-100 sticky top-0">
            <tr>
              {header.map((h, i) => (
                <th key={i} className="px-2 py-1 text-left font-semibold text-gray-700 border-b border-gray-200 whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {body.map((row, i) => (
              <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                {row.map((cell, j) => (
                  <td key={j} className="px-2 py-0.5 text-gray-700 border-b border-gray-50 whitespace-nowrap max-w-[200px] truncate">{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {totalRows > 200 && (
        <p className="text-[9px] text-gray-400 mt-1.5">
          Showing 200 of {totalRows.toLocaleString()} rows — all {totalRows.toLocaleString()} rows fully registered.
        </p>
      )}
    </div>
  );
}

function FileContent({ file }: { file: IngestedFile }) {
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  const isCSV = ext === "csv" || ext === "tsv";
  const isSheet = ["xlsx","xls","xlsm","ods","numbers"].includes(ext);

  // Video player
  if (file.blobUrl && file.mimeType.startsWith("video/")) {
    return (
      <div className="px-3 pb-3">
        <video controls src={file.blobUrl} className="w-full rounded-md bg-black max-h-56" />
      </div>
    );
  }

  // Audio player
  if (file.blobUrl && file.mimeType.startsWith("audio/")) {
    return (
      <div className="px-3 pb-3">
        <audio controls src={file.blobUrl} className="w-full" />
      </div>
    );
  }

  // Image
  if (file.dataUrl) {
    return (
      <div className="px-3 pb-3">
        <img src={file.dataUrl} alt={file.name} className="w-full rounded-md object-contain bg-gray-50 border border-gray-100 max-h-72" />
      </div>
    );
  }

  // Text content
  if (file.content) {
    const isInfo = file.status === "info";
    return (
      <div className="px-3 pb-3">
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-2">
            {!isInfo && file.wordCount > 0 && (
              <span className="text-[9px] text-gray-400">
                {file.wordCount.toLocaleString()} words · {file.charCount.toLocaleString()} chars
              </span>
            )}
          </div>
          {!isInfo && (
            <span className="flex items-center gap-1 text-[9px] font-semibold text-[#6aaa1e]">
              <CheckCircle2 size={9} /> All content registered
            </span>
          )}
        </div>
        {isCSV || isSheet ? (
          <CsvTable content={file.content} />
        ) : (
          <div className="max-h-72 overflow-y-auto border border-gray-200 rounded bg-gray-50">
            <pre className="p-2.5 text-[10px] text-gray-700 whitespace-pre-wrap break-words leading-relaxed font-mono">
              {file.content}
            </pre>
          </div>
        )}
      </div>
    );
  }

  return null;
}

function FileCard({
  file,
  onRemove,
  onSendToInventory,
  inventorySent,
}: {
  file: IngestedFile;
  onRemove: () => void;
  onSendToInventory: () => void;
  inventorySent: boolean;
}) {
  // Default open so content is immediately visible
  const [open, setOpen] = useState(true);
  const isReady = file.status === "ready" || file.status === "info";
  const isInfo = file.status === "info";
  const ext = file.name.split(".").pop()?.toUpperCase() || "FILE";
  const hasContent = isReady && (file.content || file.dataUrl || file.blobUrl);

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      {/* Header row */}
      <div className="flex items-center gap-2 px-3 py-2 group">
        {/* Expand/collapse chevron — left side */}
        <button
          onClick={() => hasContent && setOpen((p) => !p)}
          className={`shrink-0 ${hasContent ? "cursor-pointer" : "cursor-default"}`}
        >
          {hasContent
            ? open
              ? <ChevronDown size={13} className="text-gray-400" />
              : <ChevronRight size={13} className="text-gray-400" />
            : <div className="w-3 h-3" />}
        </button>

        {/* Thumbnail */}
        <div className="w-7 h-7 rounded bg-gray-100 flex items-center justify-center shrink-0 overflow-hidden">
          {file.dataUrl && file.mimeType.startsWith("image/") ? (
            <img src={file.dataUrl} alt={file.name} className="w-7 h-7 rounded object-cover" />
          ) : (
            <span className="text-[8px] font-bold text-gray-500">{ext}</span>
          )}
        </div>

        {/* Name + meta */}
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-semibold text-gray-800 truncate">{file.name}</p>
          <p className="text-[9px] text-gray-400">
            {formatSize(file.size)}
            {file.wordCount > 0 && ` · ${file.wordCount.toLocaleString()} words`}
          </p>
        </div>

        {/* Status + actions */}
        <div className="shrink-0 flex items-center gap-1.5">
          {file.status === "processing" && <Loader2 size={11} className="animate-spin text-gray-400" />}
          {file.status === "ready" && <CheckCircle2 size={11} className="text-[#8dc63f]" />}
          {file.status === "info" && <Info size={11} className="text-blue-400" aria-label="Metadata registered" />}

          {isReady && (
            <button
              onClick={onSendToInventory}
              disabled={inventorySent}
              title={inventorySent ? "Already in Inventory" : "Send to Inventory"}
              className={`opacity-0 group-hover:opacity-100 flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-medium rounded border transition-all
                ${inventorySent
                  ? "opacity-100 bg-[#f0f8e8] text-[#6aaa1e] border-[#c8e89a]"
                  : "bg-white text-gray-500 border-gray-200 hover:bg-[#f0f8e8] hover:text-[#4a7a10] hover:border-[#c8e89a]"
                }`}
            >
              <PackagePlus size={9} />
              {inventorySent ? "In Inv." : "→ Inv."}
            </button>
          )}

          <button onClick={onRemove} className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-gray-500 transition-opacity">
            <X size={11} />
          </button>
        </div>
      </div>

      {/* Content — auto-open, scrollable */}
      {file.status === "processing" && (
        <div className="border-t border-gray-100 px-3 py-3 flex items-center gap-2">
          <Loader2 size={12} className="animate-spin text-gray-400" />
          <span className="text-[10px] text-gray-400">Extracting content…</span>
        </div>
      )}
      {hasContent && open && (
        <div className="border-t border-gray-100">
          <FileContent file={file} />
        </div>
      )}
      {isInfo && !open && (
        <div className="border-t border-gray-100 px-3 py-1.5">
          <span className="text-[9px] text-blue-400">Binary format — click to expand details</span>
        </div>
      )}
    </div>
  );
}

function FilesCard({
  isExpanded,
  onToggle,
  onRemove,
}: {
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
}) {
  const { ingestedFiles, addFile, removeFile, addToInventory, inventoryFiles } = useWorkspace();
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const uid = useId();

  const allFiles = ingestedFiles.filter((f) => f.categoryId === "files");
  const readyFiles = allFiles.filter((f) => f.status === "ready" || f.status === "info");
  const totalWords = readyFiles.reduce((sum, f) => sum + f.wordCount, 0);
  const totalChars = readyFiles.reduce((sum, f) => sum + f.charCount, 0);
  const inventoryIds = new Set(inventoryFiles.map((f) => f.id));

  const processFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      for (const file of files) {
        const id = `${uid}-${file.name}-${file.size}-${Date.now()}`;
        const placeholder: IngestedFile = {
          id,
          categoryId: "files",
          name: file.name,
          mimeType: file.type || "application/octet-stream",
          size: file.size,
          content: null,
          dataUrl: null,
          blobUrl: null,
          status: "processing",
          wordCount: 0,
          charCount: 0,
        };
        addFile(placeholder);
        const result = await extractFileContent(file);
        addFile({ ...placeholder, ...result });
      }
    },
    [uid, addFile]
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      if (e.dataTransfer.files.length) processFiles(e.dataTransfer.files);
    },
    [processFiles]
  );

  const onInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files?.length) {
        processFiles(e.target.files);
        e.target.value = "";
      }
    },
    [processFiles]
  );

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 text-left">
          {isExpanded
            ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <FileText size={12} className="text-gray-400 shrink-0" />
          <span className="text-xs font-semibold text-gray-800">Files</span>
          {allFiles.length > 0 && (
            <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-[#8dc63f] text-black rounded-full leading-none">
              {readyFiles.length}/{allFiles.length}
            </span>
          )}
          {totalWords > 0 && (
            <span className="ml-1 px-1.5 py-0.5 text-[9px] text-gray-500 bg-gray-100 rounded-full leading-none">
              {totalWords.toLocaleString()}w
            </span>
          )}
        </button>
        <button onClick={onRemove} className="ml-2 text-gray-300 hover:text-gray-500 transition-colors shrink-0">
          <X size={12} />
        </button>
      </div>

      {isExpanded && (
        <div className="border-t border-gray-100">

          {/* Integrity banner */}
          {totalWords > 0 && (
            <div className="mx-3 mt-2 mb-2 px-2.5 py-1.5 rounded-md bg-[#f0f8e8] border border-[#c8e89a] flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 size={10} className="text-[#6aaa1e]" />
                <span className="text-[9px] font-semibold text-[#4a7a10]">
                  {totalWords.toLocaleString()} words · {totalChars.toLocaleString()} characters registered
                </span>
              </div>
              <span className="text-[9px] text-[#6aaa1e]">{readyFiles.length} file{readyFiles.length !== 1 ? "s" : ""}</span>
            </div>
          )}

          {/* Drop zone */}
          <div
            className={`mx-3 mb-3 border-2 border-dashed rounded-lg flex flex-col items-center justify-center gap-1.5 py-5 cursor-pointer transition-colors ${
              dragging ? "border-[#8dc63f] bg-[#f8fdf0]" : "border-gray-200 hover:border-[#8dc63f]/50 hover:bg-gray-50"
            }`}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
          >
            <Upload size={18} className={dragging ? "text-[#8dc63f]" : "text-gray-300"} />
            <p className="text-[10px] text-gray-500 text-center font-medium">
              Drop anything here or <span className="text-[#6aaa1e]">browse</span>
            </p>
            <p className="text-[9px] text-gray-400 text-center leading-relaxed px-4">
              Documents · PDFs · Spreadsheets · Images · Video · Audio · Code<br />
              3D · Design · Archives · Data · Fonts · Anything
            </p>
            {/* Accept everything — no restrictions */}
            <input
              ref={inputRef}
              type="file"
              multiple
              className="hidden"
              onChange={onInputChange}
            />
          </div>

          {/* File cards — content auto-expanded */}
          {allFiles.length > 0 && (
            <div className="px-3 pb-3">
              {allFiles.map((file) => (
                <FileCard
                  key={file.id}
                  file={file}
                  onRemove={() => removeFile(file.id)}
                  onSendToInventory={() => addToInventory(file)}
                  inventorySent={inventoryIds.has(file.id)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function NotesCard({
  isExpanded,
  onToggle,
  onRemove,
}: {
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
}) {
  const { notes, setNotes } = useWorkspace();
  const wordCount = notes.trim() ? notes.trim().split(/\s+/).length : 0;

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-2 bg-white shadow-sm">
      <div className="flex items-center px-3 py-2">
        <button onClick={onToggle} className="flex items-center gap-1.5 flex-1 text-left">
          {isExpanded
            ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
            : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
          <PenLine size={12} className="text-gray-400 shrink-0" />
          <span className="text-xs font-semibold text-gray-800">Notes</span>
          {wordCount > 0 && (
            <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-[#8dc63f] text-black rounded-full leading-none">
              {wordCount.toLocaleString()}w
            </span>
          )}
        </button>
        <button onClick={onRemove} className="ml-2 text-gray-300 hover:text-gray-500 transition-colors shrink-0">
          <X size={12} />
        </button>
      </div>

      {isExpanded && (
        <div className="border-t border-gray-100 p-3">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Type or paste anything — ideas, research, entire documents, observations, quotes…"
            className="w-full h-40 text-[11px] text-gray-700 placeholder-gray-300 resize-none border border-gray-200 rounded-md px-2.5 py-2 leading-relaxed focus:outline-none focus:border-[#8dc63f] transition-colors"
          />
          {notes.trim() && (
            <div className="flex items-center justify-between mt-1.5">
              <div className="flex items-center gap-2">
                <span className="text-[9px] text-gray-400">{wordCount.toLocaleString()} words</span>
                <span className="text-[9px] text-gray-400">{notes.length.toLocaleString()} chars</span>
              </div>
              <button onClick={() => setNotes("")} className="text-[9px] text-gray-400 hover:text-gray-600 transition-colors">
                Clear
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function BrainstormAccordionCard({
  category,
  isExpanded,
  onToggle,
  onRemove,
}: {
  category: BrainstormCategory;
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
}) {
  if (category.type === "notes") {
    return <NotesCard isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove} />;
  }
  return <FilesCard isExpanded={isExpanded} onToggle={onToggle} onRemove={onRemove} />;
}
