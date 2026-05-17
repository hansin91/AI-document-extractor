import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import StatusBadge from "../components/StatusBadge";
import DocTypeBadge from "../components/DocTypeBadge";
import { Search, Upload, Trash2, Download } from "lucide-react";
import { toast } from "sonner";
import { API } from "../lib/api";

const TYPES = ["all", "claim", "policy", "invoice", "other"];
const STATUSES = ["all", "processing", "completed", "error"];

export default function Documents() {
  const [docs, setDocs] = useState([]);
  const [docType, setDocType] = useState("all");
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api.get("/documents", { params: { doc_type: docType, status } })
      .then((r) => setDocs(r.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [docType, status]);

  // Auto-refresh processing docs
  useEffect(() => {
    const hasProcessing = docs.some((d) => d.status === "processing");
    if (!hasProcessing) return;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
    /* eslint-disable-next-line */
  }, [docs]);

  const filtered = docs.filter((d) =>
    !q || d.filename.toLowerCase().includes(q.toLowerCase()) || (d.summary || "").toLowerCase().includes(q.toLowerCase())
  );

  const del = async (id) => {
    if (!window.confirm("Delete this document?")) return;
    await api.delete(`/documents/${id}`);
    toast.success("Deleted");
    load();
  };

  const exportData = async (format) => {
    try {
      const params = new URLSearchParams({ format });
      if (docType !== "all") params.set("doc_type", docType);
      if (status !== "all") params.set("status", status);
      const token = localStorage.getItem("docintel_token");
      const res = await fetch(`${API}/documents/export?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const ts = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
      a.download = `docintel-export-${ts}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${filtered.length} document${filtered.length === 1 ? "" : "s"} as ${format.toUpperCase()}`);
    } catch (e) {
      toast.error("Export failed");
    }
  };

  return (
    <div data-testid="documents-page">
      <div className="border-b border-zinc-200 px-10 py-8 flex items-end justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] font-semibold text-zinc-500 mb-3">§ Documents</div>
          <h1 className="font-display text-4xl tracking-tighter font-medium">All documents</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => exportData("json")}
            disabled={!docs.length}
            className="flex items-center gap-1.5 text-xs border border-zinc-300 px-3 py-2.5 hover:border-zinc-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            data-testid="documents-export-json"
            title="Export filtered as JSON"
          >
            <Download className="w-3.5 h-3.5" /> JSON
          </button>
          <button
            onClick={() => exportData("csv")}
            disabled={!docs.length}
            className="flex items-center gap-1.5 text-xs border border-zinc-300 px-3 py-2.5 hover:border-zinc-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            data-testid="documents-export-csv"
            title="Export filtered as CSV"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <Link to="/app/upload" className="bg-[#0047FF] hover:bg-[#0035CC] text-white px-5 py-2.5 text-sm font-medium flex items-center gap-2" data-testid="documents-upload-cta">
            <Upload className="w-4 h-4" /> Upload
          </Link>
        </div>
      </div>

      {/* FILTERS */}
      <div className="border-b border-zinc-200 px-10 py-5 flex flex-wrap items-center gap-6">
        <div className="flex items-center gap-2 border border-zinc-300 px-3 py-2 min-w-[280px] focus-within:border-[#0047FF]">
          <Search className="w-4 h-4 text-zinc-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search filename or summary" className="flex-1 outline-none text-sm font-mono bg-transparent" data-testid="documents-search-input" />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs uppercase tracking-[0.18em] text-zinc-500 font-semibold">Type:</span>
          {TYPES.map((t) => (
            <button key={t} onClick={() => setDocType(t)} data-testid={`filter-type-${t}`}
              className={`text-xs px-3 py-1.5 border transition-colors ${docType === t ? "bg-zinc-950 text-white border-zinc-950" : "border-zinc-300 text-zinc-700 hover:border-zinc-900"}`}>
              {t}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs uppercase tracking-[0.18em] text-zinc-500 font-semibold">Status:</span>
          {STATUSES.map((s) => (
            <button key={s} onClick={() => setStatus(s)} data-testid={`filter-status-${s}`}
              className={`text-xs px-3 py-1.5 border transition-colors ${status === s ? "bg-zinc-950 text-white border-zinc-950" : "border-zinc-300 text-zinc-700 hover:border-zinc-900"}`}>
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="px-10 py-8">
        {loading ? (
          <div className="text-sm text-zinc-500 font-mono">loading…</div>
        ) : filtered.length === 0 ? (
          <div className="border border-dashed border-zinc-300 p-16 text-center" data-testid="documents-empty">
            <p className="text-sm text-zinc-500 mb-6">No matching documents.</p>
            <Link to="/app/upload" className="inline-flex items-center gap-2 bg-[#0047FF] hover:bg-[#0035CC] text-white px-5 py-2.5 text-sm transition-colors">Upload now</Link>
          </div>
        ) : (
          <div className="border border-zinc-200 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50">
                  <th className="text-left px-5 py-3 text-xs uppercase tracking-[0.18em] font-semibold text-zinc-500">Filename</th>
                  <th className="text-left px-5 py-3 text-xs uppercase tracking-[0.18em] font-semibold text-zinc-500">Type</th>
                  <th className="text-left px-5 py-3 text-xs uppercase tracking-[0.18em] font-semibold text-zinc-500">Status</th>
                  <th className="text-left px-5 py-3 text-xs uppercase tracking-[0.18em] font-semibold text-zinc-500">Summary</th>
                  <th className="text-left px-5 py-3 text-xs uppercase tracking-[0.18em] font-semibold text-zinc-500">Created</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((d) => (
                  <tr key={d.id} className="border-b border-zinc-100 hover:bg-zinc-50 transition-colors" data-testid={`doc-row-${d.id}`}>
                    <td className="px-5 py-4 font-mono max-w-xs truncate">{d.filename}</td>
                    <td className="px-5 py-4"><DocTypeBadge type={d.doc_type} /></td>
                    <td className="px-5 py-4"><StatusBadge status={d.status} /></td>
                    <td className="px-5 py-4 max-w-md truncate text-zinc-600 text-xs">{d.summary || "—"}</td>
                    <td className="px-5 py-4 font-mono text-xs text-zinc-500 whitespace-nowrap">{new Date(d.created_at).toLocaleDateString()}</td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <Link to={`/app/documents/${d.id}`} className="text-[#0047FF] text-xs link-underline mr-4" data-testid={`doc-view-${d.id}`}>View →</Link>
                      <button onClick={() => del(d.id)} className="text-zinc-400 hover:text-[#FF2A00] transition-colors" data-testid={`doc-delete-${d.id}`} title="Delete">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
