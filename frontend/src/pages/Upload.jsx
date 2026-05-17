import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { Upload as UploadIcon, FileText, X } from "lucide-react";
import { toast } from "sonner";

const ACCEPT = ".pdf,.png,.jpg,.jpeg,.txt,.csv";

export default function Upload() {
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const [files, setFiles] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const dropped = Array.from(e.dataTransfer.files);
    setFiles((prev) => [...prev, ...dropped]);
  };

  const onPick = (e) => {
    const picked = Array.from(e.target.files || []);
    setFiles((prev) => [...prev, ...picked]);
  };

  const remove = (i) => setFiles((f) => f.filter((_, idx) => idx !== i));

  const submit = async () => {
    if (!files.length) return;
    setUploading(true);
    let firstId = null;
    let success = 0;
    for (const f of files) {
      try {
        const form = new FormData();
        form.append("file", f);
        const { data } = await api.post("/documents", form, { headers: { "Content-Type": "multipart/form-data" } });
        if (!firstId) firstId = data.id;
        success++;
      } catch (err) {
        toast.error(`${f.name}: ${err?.response?.data?.detail || "upload failed"}`);
      }
    }
    setUploading(false);
    if (success > 0) {
      toast.success(`Uploaded ${success} document${success > 1 ? "s" : ""}. Processing started.`);
      if (success === 1 && firstId) navigate(`/app/documents/${firstId}`);
      else navigate("/app/documents");
    }
  };

  return (
    <div data-testid="upload-page">
      <div className="border-b border-zinc-200 px-10 py-8">
        <div className="text-xs uppercase tracking-[0.2em] font-semibold text-zinc-500 mb-3">§ Intake</div>
        <h1 className="font-display text-4xl tracking-tighter font-medium">Upload documents</h1>
        <p className="text-sm text-zinc-600 mt-3 max-w-2xl">Drop PDFs, images, or text files. We'll classify and extract structured fields with Claude Sonnet 4.5.</p>
      </div>

      <div className="px-10 py-10 max-w-4xl">
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={`border-2 border-dashed p-16 text-center cursor-pointer transition-colors ${
            dragging ? "border-[#0047FF] bg-blue-50" : "border-zinc-300 hover:border-zinc-900 bg-zinc-50"
          }`}
          data-testid="upload-dropzone"
        >
          <UploadIcon className="w-10 h-10 text-zinc-400 mx-auto mb-5" />
          <div className="font-display text-xl tracking-tight font-medium mb-2">
            {dragging ? "Drop to upload" : "Drop files here or click to browse"}
          </div>
          <div className="text-xs text-zinc-500 font-mono">PDF · PNG · JPG · TXT · CSV — max 20MB each</div>
          <input ref={inputRef} type="file" multiple accept={ACCEPT} onChange={onPick} className="hidden" data-testid="upload-file-input" />
        </div>

        {files.length > 0 && (
          <div className="mt-8 border border-zinc-200" data-testid="upload-file-list">
            <div className="border-b border-zinc-200 px-5 py-3 bg-zinc-50 flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.18em] font-semibold text-zinc-500">Queued · {files.length}</span>
              <button onClick={() => setFiles([])} className="text-xs text-zinc-500 hover:text-[#FF2A00] transition-colors" data-testid="upload-clear-all">Clear all</button>
            </div>
            {files.map((f, i) => (
              <div key={i} className="flex items-center justify-between px-5 py-3 border-b border-zinc-100 last:border-b-0">
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="w-4 h-4 text-zinc-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-mono text-sm truncate">{f.name}</div>
                    <div className="font-mono text-xs text-zinc-500">{(f.size / 1024).toFixed(1)} KB · {f.type || "unknown"}</div>
                  </div>
                </div>
                <button onClick={() => remove(i)} className="text-zinc-400 hover:text-[#FF2A00] transition-colors" data-testid={`upload-remove-${i}`}>
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        <button
          onClick={submit}
          disabled={!files.length || uploading}
          className="mt-8 bg-[#0047FF] hover:bg-[#0035CC] disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-3 text-sm font-medium transition-colors"
          data-testid="upload-submit-button"
        >
          {uploading ? "Uploading…" : `Process ${files.length || ""} document${files.length === 1 ? "" : "s"}`}
        </button>
      </div>
    </div>
  );
}
