import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { FileText, Clock, AlertCircle, CheckCircle2, ArrowUpRight, TrendingUp } from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import DocTypeBadge from "../components/DocTypeBadge";

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [docs, setDocs] = useState([]);

  useEffect(() => {
    api.get("/stats").then((r) => setStats(r.data)).catch(() => {});
    api.get("/documents").then((r) => setDocs(r.data.slice(0, 8))).catch(() => {});
  }, []);

  const cards = [
    { label: "Total documents", value: stats?.total ?? "—", icon: FileText, sub: `${stats?.recent_7d ?? 0} in last 7d` },
    { label: "Completed", value: stats?.completed ?? "—", icon: CheckCircle2, sub: `${stats?.accuracy ?? "—"}${stats?.accuracy ? "% avg confidence" : ""}`, tint: "text-[#0047FF]" },
    { label: "Processing", value: stats?.processing ?? "—", icon: Clock, sub: "in AI queue" },
    { label: "Needs review", value: stats?.errored ?? "—", icon: AlertCircle, sub: "errors / low confidence", tint: stats?.errored ? "text-[#FF2A00]" : "" },
  ];

  return (
    <div data-testid="dashboard-page">
      {/* HEADER */}
      <div className="border-b border-zinc-200 px-10 py-8 flex items-end justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] font-semibold text-zinc-500 mb-3">§ Overview</div>
          <h1 className="font-display text-4xl tracking-tighter font-medium">Dashboard</h1>
        </div>
        <Link to="/app/upload" className="bg-[#0047FF] hover:bg-[#0035CC] text-white px-5 py-2.5 text-sm font-medium flex items-center gap-2 transition-colors" data-testid="dashboard-upload-cta">
          Upload document <ArrowUpRight className="w-4 h-4" />
        </Link>
      </div>

      {/* STATS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-4 border-b border-zinc-200">
        {cards.map((c, i) => (
          <div key={i} className={`p-8 ${i < 3 ? "border-r border-zinc-200" : ""}`} data-testid={`stat-card-${i}`}>
            <div className="flex items-center justify-between mb-6">
              <span className="text-xs uppercase tracking-[0.2em] font-semibold text-zinc-500">{c.label}</span>
              <c.icon className={`w-4 h-4 text-zinc-400 ${c.tint || ""}`} />
            </div>
            <div className={`font-display text-5xl tracking-tighter font-medium mb-2 ${c.tint || ""}`}>{c.value}</div>
            <div className="text-xs text-zinc-500 font-mono">{c.sub}</div>
          </div>
        ))}
      </div>

      {/* BY TYPE */}
      <div className="grid grid-cols-1 lg:grid-cols-4 border-b border-zinc-200">
        {["claim", "policy", "invoice", "other"].map((t, i) => (
          <div key={t} className={`p-6 ${i < 3 ? "border-r border-zinc-200" : ""}`}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs uppercase tracking-[0.2em] font-semibold text-zinc-500">{t}s</span>
              <TrendingUp className="w-3.5 h-3.5 text-zinc-400" />
            </div>
            <div className="font-display text-3xl tracking-tighter font-medium" data-testid={`type-count-${t}`}>
              {stats?.by_type?.[t] ?? "—"}
            </div>
          </div>
        ))}
      </div>

      {/* RECENT */}
      <div className="px-10 py-8">
        <div className="flex items-end justify-between mb-6">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] font-semibold text-zinc-500 mb-2">§ Recent</div>
            <h2 className="font-display text-2xl tracking-tight font-medium">Latest activity</h2>
          </div>
          <Link to="/app/documents" className="text-sm text-[#0047FF] link-underline" data-testid="dashboard-view-all">View all →</Link>
        </div>

        {docs.length === 0 ? (
          <div className="border border-dashed border-zinc-300 p-16 text-center" data-testid="dashboard-empty">
            <FileText className="w-8 h-8 text-zinc-300 mx-auto mb-4" />
            <p className="text-sm text-zinc-500 mb-6">No documents yet. Upload your first to begin.</p>
            <Link to="/app/upload" className="inline-flex items-center gap-2 bg-[#0047FF] hover:bg-[#0035CC] text-white px-5 py-2.5 text-sm transition-colors" data-testid="dashboard-empty-upload">
              Upload document
            </Link>
          </div>
        ) : (
          <div className="border border-zinc-200">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50">
                  <th className="text-left px-5 py-3 text-xs uppercase tracking-[0.18em] font-semibold text-zinc-500">Filename</th>
                  <th className="text-left px-5 py-3 text-xs uppercase tracking-[0.18em] font-semibold text-zinc-500">Type</th>
                  <th className="text-left px-5 py-3 text-xs uppercase tracking-[0.18em] font-semibold text-zinc-500">Status</th>
                  <th className="text-left px-5 py-3 text-xs uppercase tracking-[0.18em] font-semibold text-zinc-500">Uploaded</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {docs.map((d) => (
                  <tr key={d.id} className="border-b border-zinc-100 hover:bg-zinc-50 transition-colors" data-testid={`dashboard-doc-row-${d.id}`}>
                    <td className="px-5 py-4 font-mono truncate max-w-xs">{d.filename}</td>
                    <td className="px-5 py-4"><DocTypeBadge type={d.doc_type} /></td>
                    <td className="px-5 py-4"><StatusBadge status={d.status} /></td>
                    <td className="px-5 py-4 font-mono text-xs text-zinc-500">{new Date(d.created_at).toLocaleString()}</td>
                    <td className="px-5 py-4 text-right">
                      <Link to={`/app/documents/${d.id}`} className="text-[#0047FF] text-xs link-underline" data-testid={`dashboard-doc-view-${d.id}`}>View →</Link>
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
