import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success("Signed in");
      navigate("/app/dashboard");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Login failed");
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-12 bg-zinc-950 text-white border-r border-zinc-800">
        <Link to="/" className="flex items-center gap-2" data-testid="login-logo">
          <div className="w-7 h-7 bg-[#0047FF] flex items-center justify-center">
            <span className="text-white font-mono text-xs font-bold">DI</span>
          </div>
          <span className="font-display font-semibold text-lg tracking-tight">DocIntel</span>
        </Link>
        <div className="max-w-md">
          <div className="text-xs uppercase tracking-[0.2em] text-zinc-500 mb-6">§ Control Room</div>
          <h2 className="font-display text-4xl tracking-tighter leading-none font-medium mb-6">
            Sign in to your<br />intelligence layer.
          </h2>
          <p className="text-zinc-400 leading-relaxed text-sm">
            Resume where you left off — pending reviews, queued extractions, audit trails. All right here.
          </p>
        </div>
        <div className="font-mono text-xs text-zinc-600">v0.1.0 — © 2026 DocIntel Labs</div>
      </div>

      <div className="flex items-center justify-center p-8 lg:p-16 bg-white">
        <form onSubmit={submit} className="w-full max-w-md" data-testid="login-form">
          <Link to="/" className="lg:hidden flex items-center gap-2 mb-10" data-testid="mobile-logo">
            <div className="w-7 h-7 bg-[#0047FF] flex items-center justify-center">
              <span className="text-white font-mono text-xs font-bold">DI</span>
            </div>
            <span className="font-display font-semibold text-lg">DocIntel</span>
          </Link>
          <div className="text-xs uppercase tracking-[0.2em] font-semibold text-zinc-500 mb-4">§ Login</div>
          <h1 className="font-display text-4xl tracking-tighter leading-none font-medium mb-10">Welcome back.</h1>

          <label className="block text-xs uppercase tracking-[0.18em] text-zinc-500 mb-2">Email</label>
          <input
            type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-zinc-300 px-4 py-3 mb-6 focus:outline-none focus:border-[#0047FF] font-mono text-sm"
            placeholder="you@company.com"
            data-testid="login-email-input"
          />

          <label className="block text-xs uppercase tracking-[0.18em] text-zinc-500 mb-2">Password</label>
          <input
            type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-zinc-300 px-4 py-3 mb-8 focus:outline-none focus:border-[#0047FF] font-mono text-sm"
            placeholder="••••••••"
            data-testid="login-password-input"
          />

          <button
            type="submit" disabled={loading}
            className="w-full bg-[#0047FF] hover:bg-[#0035CC] disabled:opacity-60 text-white py-3 text-sm font-medium transition-colors flex items-center justify-center gap-2"
            data-testid="login-submit-button"
          >
            {loading ? "Signing in…" : <>Sign in <ArrowRight className="w-4 h-4" /></>}
          </button>

          <p className="text-sm text-zinc-500 mt-8" data-testid="login-signup-prompt">
            New here? <Link to="/signup" className="text-[#0047FF] link-underline" data-testid="login-link-signup">Create an account →</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
