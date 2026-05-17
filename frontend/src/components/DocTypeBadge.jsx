export default function DocTypeBadge({ type }) {
  if (!type) return <span className="text-xs text-zinc-400 font-mono">—</span>;
  const map = {
    claim: "border-zinc-900 text-zinc-900",
    policy: "border-[#0047FF] text-[#0047FF]",
    invoice: "border-zinc-700 text-zinc-700",
    other: "border-zinc-400 text-zinc-500",
  };
  return (
    <span className={`inline-block text-[10px] uppercase tracking-[0.18em] font-semibold px-2 py-1 border ${map[type] || map.other}`} data-testid={`doctype-${type}`}>
      {type}
    </span>
  );
}
