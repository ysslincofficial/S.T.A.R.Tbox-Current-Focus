import { useState, useRef, useCallback, useId } from "react";
import {
  ChevronDown, ChevronRight, X, Upload,
  FileText, PenLine, CheckCircle2, AlertCircle, Loader2,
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
    description: "Drop any file — documents, images, data, code, audio, or video. Text content is extracted automatically.",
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

function FileRow({ file, onRemove }: { file: IngestedFile; onRemove: () => void }) {
  const ext = file.name.split(".").pop()?.toUpperCase() ?? "FILE";
  return (
    <div className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-gray-50 group">
      <div className="w-7 h-7 rounded bg-gray-100 flex items-center justify-center shrink-0">
        {file.dataUrl && file.mimeType.startsWith("image/") ? (
          <img src={file.dataUrl} alt={file.name} className="w-7 h-7 rounded object-cover" />
        ) : (
          <span className="text-[8px] font-bold text-gray-500">{ext}</span>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[11px] font-medium text-gray-700 truncate">{file.name}</p>
        <p className="text-[9px] text-gray-400">{formatSize(file.size)}</p>
      </div>
      <div className="shrink-0 flex items-center gap-1.5">
        {file.status === "processing" && <Loader2 size={11} className="animate-spin text-gray-400" />}
        {file.status === "ready" && <CheckCircle2 size={11} className="text-[#8dc63f]" />}
        {file.status === "unsupported" && (
          <AlertCircle size={11} className="text-amber-400" title="Binary — text extraction not available" />
        )}
        <button
          onClick={onRemove}
          className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-gray-500 transition-opacity"
        >
          <X size={11} />
        </button>
      </div>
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
  const { ingestedFiles, addFile, removeFile } = useWorkspace();
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const uid = useId();

  const allFiles = ingestedFiles.filter((f) => f.categoryId === "files");
  const readyCount = allFiles.filter((f) => f.status === "ready").length;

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
          status: "processing",
        };
        addFile(placeholder);
        const { content, dataUrl, status } = await extractFileContent(file);
        addFile({ ...placeholder, content, dataUrl, status });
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
              {readyCount}/{allFiles.length}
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
            Drop any file — documents, images, data, code, audio, or video. Text is extracted automatically.
          </p>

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
            <div className="px-1 pb-2 max-h-48 overflow-y-auto">
              {allFiles.map((file) => (
                <FileRow key={file.id} file={file} onRemove={() => removeFile(file.id)} />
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
              {wordCount}w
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
            placeholder="Type or paste any text here — ideas, research, observations, quotes…"
            className="w-full h-40 text-[11px] text-gray-700 placeholder-gray-300 resize-none border border-gray-200 rounded-md px-2.5 py-2 leading-relaxed focus:outline-none focus:border-[#8dc63f] transition-colors"
          />
          {notes.trim() && (
            <div className="flex items-center justify-between mt-1.5">
              <span className="text-[9px] text-gray-400">{wordCount} word{wordCount !== 1 ? "s" : ""}</span>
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
