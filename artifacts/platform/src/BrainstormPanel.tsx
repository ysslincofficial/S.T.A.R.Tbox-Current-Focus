import { useState, useRef, useCallback, useId } from "react";
import {
  ChevronDown, ChevronRight, X, Upload,
  FileText, PenLine, CheckCircle2, AlertCircle, Loader2,
  Eye, EyeOff, PackagePlus,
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
    description: "Drop any file — documents, images, data, code, audio, or video. Full content is extracted and registered.",
  },
  {
    id: "notes",
    label: "Notes",
    type: "notes",
    description: "Type or paste any text directly into the workspace.",
  },
];

const ALL_FILE_TYPES =
  ".pdf,.doc,.docx,.odt,.rtf,.txt,.md,.rst,.tex,.pages," +
  ".png,.jpg,.jpeg,.gif,.webp,.svg,.bmp,.tiff,.avif," +
  ".csv,.tsv,.json,.xml,.xlsx,.xls,.yaml,.yml,.toml," +
  ".mp3,.wav,.ogg,.m4a,.flac,.aac,.opus,.wma," +
  ".mp4,.mov,.avi,.webm,.mkv,.m4v,.flv,.wmv," +
  ".js,.jsx,.ts,.tsx,.py,.rb,.go,.rs,.java,.cpp,.c,.h,.cs,.php,.swift,.kt,.dart,.sql,.sh,.bash,.html,.css,.scss,.vue,.svelte,.r,.pl,.lua,.ex,.hs,.elm,.ml,.fs,.graphql,.proto,.tf";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function CsvTable({ content }: { content: string }) {
  const lines = content.split("\n").filter((l) => l.trim());
  const allRows = lines.map((l) => l.split(",").map((c) => c.trim().replace(/^"|"$/g, "")));
  const header = allRows[0] || [];
  const body = allRows.slice(1, 201);
  const totalRows = lines.length - 1;

  return (
    <div>
      <div className="overflow-auto max-h-64 border border-gray-200 rounded text-[10px]">
        <table className="w-full border-collapse">
          <thead className="bg-gray-100 sticky top-0">
            <tr>
              {header.map((h, i) => (
                <th key={i} className="px-2 py-1 text-left font-semibold text-gray-700 border-b border-gray-200 whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {body.map((row, i) => (
              <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                {row.map((cell, j) => (
                  <td key={j} className="px-2 py-0.5 text-gray-700 border-b border-gray-50 whitespace-nowrap max-w-[200px] truncate">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {totalRows > 200 && (
        <p className="text-[9px] text-gray-400 mt-1.5">
          Showing 200 of {totalRows.toLocaleString()} rows — all {totalRows.toLocaleString()} rows are fully registered in the system.
        </p>
      )}
    </div>
  );
}

function FilePreview({ file }: { file: IngestedFile }) {
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  const isCSV = ext === "csv" || ext === "tsv";

  if (file.blobUrl && file.mimeType.startsWith("video/")) {
    return (
      <div className="px-3 pb-3 border-t border-gray-100">
        <div className="flex items-center justify-between mb-2 pt-2">
          <span className="text-[9px] font-semibold text-gray-500 uppercase tracking-wider">Video Preview</span>
          <span className="text-[9px] text-gray-400">{formatSize(file.size)}</span>
        </div>
        <video
          controls
          src={file.blobUrl}
          className="w-full rounded-md bg-black max-h-56"
        />
      </div>
    );
  }

  if (file.blobUrl && file.mimeType.startsWith("audio/")) {
    return (
      <div className="px-3 pb-3 border-t border-gray-100">
        <div className="flex items-center justify-between mb-2 pt-2">
          <span className="text-[9px] font-semibold text-gray-500 uppercase tracking-wider">Audio Preview</span>
          <span className="text-[9px] text-gray-400">{formatSize(file.size)}</span>
        </div>
        <audio controls src={file.blobUrl} className="w-full" />
      </div>
    );
  }

  if (file.dataUrl && file.mimeType.startsWith("image/")) {
    return (
      <div className="px-3 pb-3 border-t border-gray-100">
        <div className="flex items-center justify-between mb-2 pt-2">
          <span className="text-[9px] font-semibold text-gray-500 uppercase tracking-wider">Image Preview</span>
          <span className="text-[9px] text-gray-400">{formatSize(file.size)}</span>
        </div>
        <img
          src={file.dataUrl}
          alt={file.name}
          className="w-full rounded-md object-contain bg-gray-50 border border-gray-100 max-h-64"
        />
      </div>
    );
  }

  if (file.content) {
    return (
      <div className="px-3 pb-3 border-t border-gray-100">
        <div className="flex items-center justify-between mb-1.5 pt-2">
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-semibold text-gray-500 uppercase tracking-wider">
              {isCSV ? "Data Preview" : "Content Preview"}
            </span>
            {file.wordCount > 0 && (
              <span className="text-[9px] text-gray-400">
                {file.wordCount.toLocaleString()} words · {file.charCount.toLocaleString()} chars
              </span>
            )}
          </div>
          <span className="flex items-center gap-1 text-[9px] font-semibold text-[#6aaa1e]">
            <CheckCircle2 size={9} /> All content registered
          </span>
        </div>
        {isCSV ? (
          <CsvTable content={file.content} />
        ) : (
          <div className="max-h-64 overflow-auto border border-gray-200 rounded bg-gray-50">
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

function FileRow({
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
  const [previewOpen, setPreviewOpen] = useState(false);
  const ext = file.name.split(".").pop()?.toUpperCase() || "FILE";
  const isReady = file.status === "ready";
  const hasPreview = isReady && (file.content || file.dataUrl || file.blobUrl);

  return (
    <div className="border border-gray-100 rounded-md mb-1.5 overflow-hidden bg-white">
      <div className="flex items-center gap-2 px-2 py-1.5 hover:bg-gray-50 group">
        <button
          onClick={() => hasPreview && setPreviewOpen((p) => !p)}
          className={`shrink-0 ${hasPreview ? "cursor-pointer" : "cursor-default"}`}
          title={hasPreview ? (previewOpen ? "Hide preview" : "Show preview") : undefined}
        >
          {hasPreview ? (
            previewOpen
              ? <EyeOff size={11} className="text-gray-400" />
              : <Eye size={11} className="text-gray-400" />
          ) : (
            <div className="w-2.5 h-2.5" />
          )}
        </button>

        <div className="w-7 h-7 rounded bg-gray-100 flex items-center justify-center shrink-0 overflow-hidden">
          {file.dataUrl && file.mimeType.startsWith("image/") ? (
            <img src={file.dataUrl} alt={file.name} className="w-7 h-7 rounded object-cover" />
          ) : (
            <span className="text-[8px] font-bold text-gray-500">{ext}</span>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-medium text-gray-700 truncate">{file.name}</p>
          <p className="text-[9px] text-gray-400">
            {formatSize(file.size)}
            {file.wordCount > 0 && ` · ${file.wordCount.toLocaleString()} words`}
          </p>
        </div>

        <div className="shrink-0 flex items-center gap-1.5">
          {file.status === "processing" && <Loader2 size={11} className="animate-spin text-gray-400" />}
          {file.status === "ready" && <CheckCircle2 size={11} className="text-[#8dc63f]" />}
          {file.status === "unsupported" && (
            <AlertCircle size={11} className="text-amber-400" title="Format not supported for preview" />
          )}
          {isReady && (
            <button
              onClick={onSendToInventory}
              disabled={inventorySent}
              title={inventorySent ? "Already in Inventory" : "Send to Inventory"}
              className={`opacity-0 group-hover:opacity-100 flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-medium rounded border transition-all
                ${inventorySent
                  ? "bg-[#f0f8e8] text-[#6aaa1e] border-[#c8e89a] opacity-100"
                  : "bg-white text-gray-500 border-gray-200 hover:bg-[#f0f8e8] hover:text-[#4a7a10] hover:border-[#c8e89a]"
                }`}
            >
              <PackagePlus size={9} />
              {inventorySent ? "In Inv." : "→ Inv."}
            </button>
          )}
          <button
            onClick={onRemove}
            className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-gray-500 transition-opacity"
          >
            <X size={11} />
          </button>
        </div>
      </div>

      {previewOpen && hasPreview && <FilePreview file={file} />}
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
  const readyFiles = allFiles.filter((f) => f.status === "ready");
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
        const { content, dataUrl, blobUrl, status, wordCount, charCount } = await extractFileContent(file);
        addFile({ ...placeholder, content, dataUrl, blobUrl, status, wordCount, charCount });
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
          <p className="px-3 pt-2 pb-2 text-[10px] text-gray-400 leading-relaxed">
            Drop any file — documents, images, data, code, audio, or video. Every word, row, and frame is fully registered. Click the eye icon to preview.
          </p>

          {totalWords > 0 && (
            <div className="mx-3 mb-2 px-2.5 py-1.5 rounded-md bg-[#f0f8e8] border border-[#c8e89a] flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 size={10} className="text-[#6aaa1e]" />
                <span className="text-[9px] font-semibold text-[#4a7a10]">
                  {totalWords.toLocaleString()} words · {totalChars.toLocaleString()} characters fully registered
                </span>
              </div>
              <span className="text-[9px] text-[#6aaa1e]">{readyFiles.length} file{readyFiles.length !== 1 ? "s" : ""}</span>
            </div>
          )}

          <div
            className={`mx-3 mb-2 border-2 border-dashed rounded-lg flex flex-col items-center justify-center gap-1.5 py-4 cursor-pointer transition-colors ${
              dragging
                ? "border-[#8dc63f] bg-[#f8fdf0]"
                : "border-gray-200 hover:border-[#8dc63f]/50 hover:bg-gray-50"
            }`}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
          >
            <Upload size={16} className={dragging ? "text-[#8dc63f]" : "text-gray-300"} />
            <p className="text-[10px] text-gray-400 text-center">
              Drop files here or <span className="text-[#6aaa1e] font-medium">browse</span>
            </p>
            <p className="text-[9px] text-gray-300 text-center">
              Documents · Images · Video · Audio · CSV · Code — no size limit
            </p>
            <input
              ref={inputRef}
              type="file"
              accept={ALL_FILE_TYPES}
              multiple
              className="hidden"
              onChange={onInputChange}
            />
          </div>

          {allFiles.length > 0 && (
            <div className="px-2 pb-2">
              {allFiles.map((file) => (
                <FileRow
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
            placeholder="Type or paste any text here — ideas, research, observations, quotes, entire documents…"
            className="w-full h-40 text-[11px] text-gray-700 placeholder-gray-300 resize-none border border-gray-200 rounded-md px-2.5 py-2 leading-relaxed focus:outline-none focus:border-[#8dc63f] transition-colors"
          />
          {notes.trim() && (
            <div className="flex items-center justify-between mt-1.5">
              <div className="flex items-center gap-2">
                <span className="text-[9px] text-gray-400">{wordCount.toLocaleString()} word{wordCount !== 1 ? "s" : ""}</span>
                <span className="text-[9px] text-gray-400">{notes.length.toLocaleString()} chars</span>
              </div>
              <button
                onClick={() => setNotes("")}
                className="text-[9px] text-gray-400 hover:text-gray-600 transition-colors"
              >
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
