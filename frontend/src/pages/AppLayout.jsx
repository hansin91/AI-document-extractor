import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LayoutDashboard, Files, Upload, Settings as SettingsIcon, LogOut } from "lucide-react";
import { toast } from "sonner";

const NAV = [
  { to: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard, key: "dashboard" },
  { to: "/app/documents", label: "Documents", icon: Files, key: "documents" },
  { to: "/app/upload", label: "Upload", icon: Upload, key: "upload" },
  { to: "/app/settings", label: "Settings", icon: SettingsIcon, key: "settings" },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const doLogout = () => { logout(); toast.success("Signed out"); navigate("/"); };

  return (
    <div className="min-h-screen flex bg-white text-zinc-950">
      {/* SIDEBAR */}
      <aside className="w-60 shrink-0 border-r border-zinc-200 flex flex-col bg-white sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-zinc-200 flex items-center gap-2">
          <div className="w-7 h-7 bg-[#0047FF] flex items-center justify-center">
            <span className="text-white font-mono text-xs font-bold">DI</span>
          </div>
          <span className="font-display font-semibold text-lg tracking-tight">DocIntel</span>
        </div>
        <nav className="flex-1 py-4">
          <div className="px-5 text-[10px] uppercase tracking-[0.22em] text-zinc-400 font-semibold mb-3">Workspace</div>
          {NAV.map((n) => (
            <NavLink
              key={n.key}
              to={n.to}
              data-testid={`nav-${n.key}`}
              className={({ isActive }) =>
                `flex items-center gap-3 px-5 py-2.5 text-sm border-l-2 transition-colors ${
                  isActive
                    ? "border-[#0047FF] bg-zinc-50 text-zinc-950 font-medium"
                    : "border-transparent text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950"
                }`
              }
            >
              <n.icon className="w-4 h-4" /> {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-zinc-200 p-4">
          <div className="text-xs font-mono text-zinc-500 mb-1 truncate" data-testid="sidebar-user-email">{user?.email}</div>
          <div className="text-sm font-medium mb-3 truncate" data-testid="sidebar-user-name">{user?.name}</div>
          <button onClick={doLogout} className="flex items-center gap-2 text-xs text-zinc-600 hover:text-[#FF2A00] transition-colors" data-testid="sidebar-logout-button">
            <LogOut className="w-3.5 h-3.5" /> Sign out
          </button>
        </div>
      </aside>

      {/* MAIN */}
      <main className="flex-1 min-w-0">
        <Outlet />
      </main>
    </div>
  );
}
