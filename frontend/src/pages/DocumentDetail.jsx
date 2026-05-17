import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { api, fileUrl } from "../lib/api";
import StatusBadge from "../components/StatusBadge";
import DocTypeBadge from "../components/DocTypeBadge";
import KeyValueTree from "../components/KeyValueTree";
import { ArrowLeft, RefreshCw, Trash2, Download, AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export default function DocumentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    api.get(`/documents/${id}`).then((r) => setDoc(r.data)).catch(() => {}).finally(() => setLoading(false));
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id]);

  useEffect(() => {
    if (doc?.status !== "processing") return;
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
    /* eslint-disable-next-line */
  }, [doc]);

  const reprocess = async () => {
    await api.post(`/documents/${id}/reprocess`);
    toast.success("Reprocessing");
    load();
  };
  const del = async () => {
    if (!window.confirm("Delete this document?")) return;
    await api.delete(`/documents/${id}`);
    toast.success("Deleted");
    navigate("/app/documents");
  };

  if (loading) return <div className="p-10 text-sm text-zinc-500 font-mono">loading…</div>;
  if (!doc) return <div className="p-10 text-sm text-zinc-500">Not found.</div>;

  const isPdf = doc.content_type === "application/pdf";
  const isImg = doc.content_type?.startsWith("image/");

  return (
    <div data-testid="document-detail-page">
      {/* HEADER */}
      <div className="border-b border-zinc-200 px-10 py-6">
        <Link to="/app/documents" className="text-xs text-zinc-500 hover:text-[#0047FF] flex items-center gap-1 mb-3" data-testid="back-to-list">
          <ArrowLeft className="w-3.5 h-3.5" /> All documents
        </Link>
        <div className="flex items-start justify-between gap-6">
          <div className="min-w-0">
            <div className="text-xs uppercase tracking-[0.2em] font-semibold text-zinc-500 mb-2">§ Document · {doc.id.slice(0, 8)}</div>
            <h1 className="font-display text-3xl tracking-tighter font-medium truncate" data-testid="doc-filename">{doc.filename}</h1>
            <div className="flex items-center gap-4 mt-3">
              <StatusBadge status={doc.status} />
              <DocTypeBadge type={doc.doc_type} />
              {doc.classification_confidence != null && (
                <span className="text-xs font-mono text-zinc-500" data-testid="doc-confidence">
                  confidence: <span className="text-zinc-900">{(doc.classification_confidence * 100).toFixed(1)}%</span>
                </span>
              )}
              <span className="text-xs font-mono text-zinc-500">{(doc.size / 1024).toFixed(1)} KB</span>
              {doc.processed_with && (
                <span className="text-xs font-mono text-zinc-500" data-testid="doc-processed-with">
                  via <span className="text-zinc-900">{doc.processed_with}</span>
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a href={fileUrl(doc.id)} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-xs border border-zinc-300 px-3 py-2 hover:border-zinc-900 transition-colors" data-testid="doc-download">
              <Download className="w-3.5 h-3.5" /> Download
            </a>
            <button onClick={reprocess} className="flex items-center gap-1.5 text-xs border border-zinc-300 px-3 py-2 hover:border-zinc-900 transition-colors" data-testid="doc-reprocess">
              <RefreshCw className="w-3.5 h-3.5" /> Reprocess
            </button>
            <button onClick={del} className="flex items-center gap-1.5 text-xs border border-zinc-300 px-3 py-2 hover:border-[#FF2A00] hover:text-[#FF2A00] transition-colors" data-testid="doc-delete">
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          </div>
        </div>
      </div>

      {/* CONTENT */}
      <div className="grid grid-cols-1 lg:grid-cols-2">
        {/* LEFT: original file */}
        <div className="border-r border-zinc-200 min-h-[calc(100vh-200px)] bg-zinc-50 relative">
          <div className="border-b border-zinc-200 px-6 py-3 bg-white flex items-center justify-between">
            <div className="text-xs uppercase tracking-[0.2em] font-semibold text-zinc-500">§ Source</div>
            <div className="font-mono text-xs text-zinc-500">{doc.content_type}</div>
          </div>
          <div className="p-0 h-[calc(100vh-260px)]">
            {isPdf && <iframe src={fileUrl(doc.id)} title="document" className="w-full h-full border-0" data-testid="doc-pdf-frame" />}
            {isImg && (
              <div className="h-full overflow-auto p-6 flex items-start justify-center">
                <img src={fileUrl(doc.id)} alt={doc.filename} className="max-w-full h-auto border border-zinc-200" data-testid="doc-image" />
              </div>
            )}
            {!isPdf && !isImg && (
              <div className="p-10 text-sm text-zinc-500 font-mono">
                Preview not available. <a href={fileUrl(doc.id)} target="_blank" rel="noreferrer" className="text-[#0047FF] link-underline">Download file</a>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: extraction */}
        <div className="min-h-[calc(100vh-200px)] overflow-y-auto">
          <div className="border-b border-zinc-200 px-6 py-3 bg-white sticky top-0 z-10">
            <div className="text-xs uppercase tracking-[0.2em] font-semibold text-zinc-500">§ Extraction</div>
          </div>

          {doc.status === "processing" && (
            <div className="p-10 border-b border-zinc-200" data-testid="doc-processing-state">
              <div className="flex items-center gap-2 text-[#0047FF] mb-3">
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span className="text-sm font-medium">AI is analyzing your document…</span>
              </div>
              <p className="text-xs text-zinc-500 font-mono">This usually takes 5–20 seconds. The page will update automatically.</p>
            </div>
          )}

          {doc.status === "error" && (
            <div className="p-10 border-b border-zinc-200" data-testid="doc-error-state">
              <div className="flex items-center gap-2 text-[#FF2A00] mb-3">
                <AlertTriangle className="w-4 h-4" />
                <span className="text-sm font-medium">Processing failed</span>
              </div>
              <p className="text-xs text-zinc-600 font-mono break-words">{doc.error_message || "Unknown error"}</p>
              <button onClick={reprocess} className="mt-4 text-xs underline text-[#0047FF]" data-testid="doc-error-retry">Retry</button>
            </div>
          )}

          {doc.status === "completed" && (
            <>
              {doc.summary && (
                <div className="p-6 border-b border-zinc-200" data-testid="doc-summary-section">
                  <div className="text-[10px] uppercase tracking-[0.22em] font-semibold text-zinc-500 mb-2">Summary</div>
                  <p className="text-sm leading-relaxed text-zinc-800">{doc.summary}</p>
                </div>
              )}

              {doc.extracted_data && Object.keys(doc.extracted_data).length > 0 && (
                <div className="p-6 border-b border-zinc-200" data-testid="doc-keyfields-section">
                  <div className="text-[10px] uppercase tracking-[0.22em] font-semibold text-zinc-500 mb-3">Key fields</div>
                  <KeyValueTree data={doc.extracted_data} />
                </div>
              )}

              {doc.risk_flags && doc.risk_flags.length > 0 && (
                <div className="p-6 border-b border-zinc-200">
                  <div className="text-[10px] uppercase tracking-[0.22em] font-semibold text-zinc-500 mb-3">Risk flags</div>
                  <ul className="space-y-2">
                    {doc.risk_flags.map((r, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <AlertTriangle className="w-3.5 h-3.5 mt-1 text-[#FF2A00] shrink-0" />
                        <span className="text-zinc-700">{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {doc.action_items && doc.action_items.length > 0 && (
                <div className="p-6 border-b border-zinc-200">
                  <div className="text-[10px] uppercase tracking-[0.22em] font-semibold text-zinc-500 mb-3">Action items</div>
                  <ul className="space-y-2">
                    {doc.action_items.map((r, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="w-3.5 h-3.5 mt-1 text-[#0047FF] shrink-0" />
                        <span className="text-zinc-700">{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="p-6">
                <div className="text-[10px] uppercase tracking-[0.22em] font-semibold text-zinc-500 mb-3">Raw JSON</div>
                <pre className="font-mono text-[11px] leading-relaxed bg-zinc-950 text-zinc-100 p-5 overflow-auto scrollbar-thin border border-zinc-800" data-testid="doc-json-raw">
{JSON.stringify(doc.extracted_data || {}, null, 2)}
                </pre>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function KeyValueTreeRemoved() { return null; }
