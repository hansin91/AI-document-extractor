import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";

export default function Signup() {
  const navigate = useNavigate();
  const { signup } = useAuth();
  const [form, setForm] = useState({ name: "", company: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) { toast.error("Password must be at least 6 characters"); return; }
    setLoading(true);
    try {
      await signup(form);
      toast.success("Account created");
      navigate("/app/dashboard");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Sign up failed");
    } finally { setLoading(false); }
  };

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-12 bg-zinc-950 text-white border-r border-zinc-800">
        <Link to="/" className="flex items-center gap-2" data-testid="signup-logo">
          <div className="w-7 h-7 bg-[#0047FF] flex items-center justify-center">
            <span className="text-white font-mono text-xs font-bold">DI</span>
          </div>
          <span className="font-display font-semibold text-lg tracking-tight">DocIntel</span>
        </Link>
        <div className="max-w-md">
          <div className="text-xs uppercase tracking-[0.2em] text-zinc-500 mb-6">§ Free trial · 50 docs / mo</div>
          <h2 className="font-display text-4xl tracking-tighter leading-none font-medium mb-6">
            Spin up your<br />intake pipeline.
          </h2>
          <ul className="space-y-3 text-sm text-zinc-400">
            <li>— Claude Sonnet 4.5 extractions</li>
            <li>— Audit-grade JSON output</li>
            <li>— No credit card required</li>
          </ul>
        </div>
        <div className="font-mono text-xs text-zinc-600">v0.1.0 — © 2026 DocIntel Labs</div>
      </div>

      <div className="flex items-center justify-center p-8 lg:p-16 bg-white">
        <form onSubmit={submit} className="w-full max-w-md" data-testid="signup-form">
          <div className="text-xs uppercase tracking-[0.2em] font-semibold text-zinc-500 mb-4">§ Create account</div>
          <h1 className="font-display text-4xl tracking-tighter leading-none font-medium mb-10">Get started.</h1>

          <label className="block text-xs uppercase tracking-[0.18em] text-zinc-500 mb-2">Full name</label>
          <input required value={form.name} onChange={update("name")}
            className="w-full border border-zinc-300 px-4 py-3 mb-5 focus:outline-none focus:border-[#0047FF] font-mono text-sm"
            data-testid="signup-name-input" />

          <label className="block text-xs uppercase tracking-[0.18em] text-zinc-500 mb-2">Company (optional)</label>
          <input value={form.company} onChange={update("company")}
            className="w-full border border-zinc-300 px-4 py-3 mb-5 focus:outline-none focus:border-[#0047FF] font-mono text-sm"
            data-testid="signup-company-input" />

          <label className="block text-xs uppercase tracking-[0.18em] text-zinc-500 mb-2">Email</label>
          <input type="email" required value={form.email} onChange={update("email")}
            className="w-full border border-zinc-300 px-4 py-3 mb-5 focus:outline-none focus:border-[#0047FF] font-mono text-sm"
            data-testid="signup-email-input" />

          <label className="block text-xs uppercase tracking-[0.18em] text-zinc-500 mb-2">Password</label>
          <input type="password" required value={form.password} onChange={update("password")}
            className="w-full border border-zinc-300 px-4 py-3 mb-8 focus:outline-none focus:border-[#0047FF] font-mono text-sm"
            placeholder="min 6 characters"
            data-testid="signup-password-input" />

          <button type="submit" disabled={loading}
            className="w-full bg-[#0047FF] hover:bg-[#0035CC] disabled:opacity-60 text-white py-3 text-sm font-medium transition-colors flex items-center justify-center gap-2"
            data-testid="signup-submit-button">
            {loading ? "Creating account…" : <>Create account <ArrowRight className="w-4 h-4" /></>}
          </button>

          <p className="text-sm text-zinc-500 mt-8">
            Have an account? <Link to="/login" className="text-[#0047FF] link-underline" data-testid="signup-link-login">Sign in →</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
