export default function StatusBadge({ status }) {
  const map = {
    completed: { label: "completed", cls: "bg-green-50 text-green-700 border-green-300" },
    processing: { label: "processing", cls: "bg-blue-50 text-[#0047FF] border-blue-300" },
    error: { label: "error", cls: "bg-red-50 text-[#FF2A00] border-red-300" },
  };
  const m = map[status] || { label: status || "—", cls: "bg-zinc-100 text-zinc-600 border-zinc-300" };
  return (
    <span className={`inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] font-semibold px-2 py-1 border ${m.cls}`} data-testid={`status-${status}`}>
      {status === "processing" && <span className="w-1.5 h-1.5 bg-current rounded-full pulse-dot" />}
      {m.label}
    </span>
  );
}
