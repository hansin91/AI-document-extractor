function fmt(v) {
  if (v === null || v === undefined) return "—";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

function Pair({ label, value }) {
  return (
    <div className="flex items-start gap-3 py-1.5">
      <div className="text-[10px] uppercase tracking-[0.18em] font-semibold text-zinc-500 min-w-[140px] shrink-0 pt-0.5">
        {label.replace(/_/g, " ")}
      </div>
      <div className="flex-1 min-w-0 font-mono text-xs text-zinc-900 break-all">{fmt(value)}</div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="mb-5">
      <div className="text-[10px] uppercase tracking-[0.18em] font-semibold text-zinc-400 mb-2 border-b border-zinc-200 pb-1.5">{title}</div>
      {children}
    </div>
  );
}

export default function ExtractedView({ data }) {
  if (!data || typeof data !== "object") return <div className="text-sm text-zinc-500">No extracted data.</div>;

  const keyFields = data.key_fields && typeof data.key_fields === "object" ? data.key_fields : null;
  const parties = Array.isArray(data.parties) ? data.parties : null;
  const dates = Array.isArray(data.dates) ? data.dates : null;
  const amounts = Array.isArray(data.amounts) ? data.amounts : null;
  const lineItems = Array.isArray(data.line_items) ? data.line_items : null;

  return (
    <div>
      {keyFields && Object.keys(keyFields).length > 0 && (
        <Section title="Key fields">
          {Object.entries(keyFields).map(([k, v]) => (
            <Pair key={k} label={k} value={v} />
          ))}
        </Section>
      )}

      {parties && parties.length > 0 && (
        <Section title="Parties">
          {parties.map((p, i) => (
            <div key={i} className="border border-zinc-200 p-3 mb-2 bg-zinc-50">
              <Pair label="name" value={p?.name} />
              <Pair label="role" value={p?.role} />
            </div>
          ))}
        </Section>
      )}

      {dates && dates.length > 0 && (
        <Section title="Dates">
          {dates.map((d, i) => (
            <Pair key={i} label={d?.label || `date_${i + 1}`} value={d?.value} />
          ))}
        </Section>
      )}

      {amounts && amounts.length > 0 && (
        <Section title="Amounts">
          {amounts.map((a, i) => (
            <Pair key={i} label={a?.label || `amount_${i + 1}`} value={`${a?.value ?? ""} ${a?.currency || ""}`.trim()} />
          ))}
        </Section>
      )}

      {lineItems && lineItems.length > 0 && (
        <Section title="Line items">
          <div className="border border-zinc-200">
            <table className="w-full text-xs font-mono">
              <thead>
                <tr className="bg-zinc-50 border-b border-zinc-200">
                  <th className="text-left px-3 py-2 font-semibold text-zinc-500">Description</th>
                  <th className="text-left px-3 py-2 font-semibold text-zinc-500">Qty</th>
                  <th className="text-right px-3 py-2 font-semibold text-zinc-500">Amount</th>
                </tr>
              </thead>
              <tbody>
                {lineItems.map((li, i) => (
                  <tr key={i} className="border-b border-zinc-100 last:border-b-0">
                    <td className="px-3 py-2">{li?.description || "—"}</td>
                    <td className="px-3 py-2">{li?.quantity || "—"}</td>
                    <td className="px-3 py-2 text-right">{li?.amount || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}
    </div>
  );
}
