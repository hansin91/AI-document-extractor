import { useAuth } from "../context/AuthContext";

export default function Settings() {
  const { user } = useAuth();
  return (
    <div data-testid="settings-page">
      <div className="border-b border-zinc-200 px-10 py-8">
        <div className="text-xs uppercase tracking-[0.2em] font-semibold text-zinc-500 mb-3">§ Settings</div>
        <h1 className="font-display text-4xl tracking-tighter font-medium">Account</h1>
      </div>

      <div className="px-10 py-10 max-w-2xl">
        <div className="border border-zinc-200">
          <div className="border-b border-zinc-200 px-6 py-3 bg-zinc-50">
            <div className="text-xs uppercase tracking-[0.18em] font-semibold text-zinc-500">Profile</div>
          </div>
          <div className="divide-y divide-zinc-100">
            <Row label="Name" value={user?.name} testid="settings-name" />
            <Row label="Email" value={user?.email} testid="settings-email" />
            <Row label="Company" value={user?.company || "—"} testid="settings-company" />
            <Row label="User ID" value={user?.id} testid="settings-user-id" mono />
            <Row label="Joined" value={user?.created_at ? new Date(user.created_at).toLocaleDateString() : "—"} testid="settings-created" />
          </div>
        </div>

        <div className="border border-zinc-200 mt-8">
          <div className="border-b border-zinc-200 px-6 py-3 bg-zinc-50">
            <div className="text-xs uppercase tracking-[0.18em] font-semibold text-zinc-500">Plan</div>
          </div>
          <div className="px-6 py-6">
            <div className="text-xs uppercase tracking-[0.18em] text-zinc-500 mb-2">Current plan</div>
            <div className="font-display text-3xl tracking-tighter font-medium mb-1">Starter</div>
            <div className="text-xs font-mono text-zinc-500">50 documents / month — free</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, testid, mono }) {
  return (
    <div className="px-6 py-4 grid grid-cols-3 gap-4">
      <div className="text-xs uppercase tracking-[0.18em] font-semibold text-zinc-500">{label}</div>
      <div className={`col-span-2 text-sm truncate ${mono ? "font-mono text-xs" : ""}`} data-testid={testid}>{value}</div>
    </div>
  );
}
