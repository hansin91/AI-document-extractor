import { Link } from "react-router-dom";
import { ArrowUpRight, FileText, Shield, Zap, Database, CheckCircle2, BarChart3 } from "lucide-react";

const HERO_IMG = "https://static.prod-images.emergentagent.com/jobs/5d811acd-7b9d-4ce4-a7b0-005d95216be3/images/c6b1c946401c045f1417afc3bfae64e5bd1e3a801696f566339441d3c3a0901e.png";
const FEATURES_IMG = "https://static.prod-images.emergentagent.com/jobs/5d811acd-7b9d-4ce4-a7b0-005d95216be3/images/9ecd9d028cc28089098d0d46ca2279a34b3c9f289068c023b51cced1ede98ab2.png";
const TESTI_IMG = "https://static.prod-images.emergentagent.com/jobs/5d811acd-7b9d-4ce4-a7b0-005d95216be3/images/56e3d1485edf02b4fa630b86f24c11cae809730dad3cfed9341742eb78ea6bc6.png";

export default function Landing() {
  return (
    <div className="min-h-screen bg-white text-zinc-950">
      {/* NAV */}
      <nav className="border-b border-zinc-200 sticky top-0 bg-white/90 backdrop-blur z-50">
        <div className="max-w-[1400px] mx-auto px-6 lg:px-12 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2" data-testid="nav-logo">
            <div className="w-7 h-7 bg-[#0047FF] flex items-center justify-center">
              <span className="text-white font-mono text-xs font-bold">DI</span>
            </div>
            <span className="font-display font-semibold text-lg tracking-tight">DocIntel</span>
          </Link>
          <div className="hidden md:flex items-center gap-10 text-sm">
            <a href="#features" className="link-underline" data-testid="nav-features">Features</a>
            <a href="#workflow" className="link-underline" data-testid="nav-workflow">Workflow</a>
            <a href="#pricing" className="link-underline" data-testid="nav-pricing">Pricing</a>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm px-4 py-2 hover:text-[#0047FF]" data-testid="nav-login">Sign in</Link>
            <Link to="/signup" className="text-sm px-4 py-2 bg-[#0047FF] text-white bg-cobalt-hover transition-colors" data-testid="nav-signup">
              Get started
            </Link>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="relative border-b border-zinc-200">
        <div className="max-w-[1400px] mx-auto grid grid-cols-12 gap-0">
          <div className="col-span-12 lg:col-span-7 border-r border-zinc-200 px-6 lg:px-12 py-16 lg:py-24">
            <div className="text-xs uppercase tracking-[0.2em] font-semibold text-zinc-500 mb-8 flex items-center gap-3">
              <span className="w-2 h-2 bg-[#0047FF] pulse-dot inline-block" /> AI / Document Intelligence
            </div>
            <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl tracking-tighter leading-[0.95] font-medium mb-8">
              Insurance documents.<br />
              <span className="text-[#0047FF]">Structured</span> in seconds.
            </h1>
            <p className="text-lg text-zinc-600 max-w-xl leading-relaxed mb-10">
              Upload claims, policies, and invoices. DocIntel uses Claude Sonnet 4.5 to classify, summarize, and extract structured JSON — auditable, accurate, enterprise-ready.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                to="/signup"
                className="group inline-flex items-center gap-2 bg-[#0047FF] hover:bg-[#0035CC] text-white px-7 py-4 text-sm font-medium transition-colors"
                data-testid="hero-cta-signup"
              >
                Start free trial
                <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </Link>
              <a href="#workflow" className="inline-flex items-center gap-2 px-7 py-4 text-sm border border-zinc-300 hover:border-zinc-900 transition-colors" data-testid="hero-cta-demo">
                See it work
              </a>
            </div>
            <div className="mt-16 grid grid-cols-3 gap-0 border-t border-zinc-200">
              {[
                { v: "99.2%", l: "Field accuracy" },
                { v: "8 sec", l: "Avg per page" },
                { v: "SOC2", l: "Type II ready" },
              ].map((s, i) => (
                <div key={i} className={`py-6 ${i < 2 ? "border-r border-zinc-200" : ""}`}>
                  <div className="font-display text-3xl font-medium tracking-tight">{s.v}</div>
                  <div className="text-xs uppercase tracking-[0.18em] text-zinc-500 mt-2">{s.l}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="col-span-12 lg:col-span-5 relative bg-zinc-50 min-h-[420px] lg:min-h-full">
            <img src={HERO_IMG} alt="Document intelligence" className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute bottom-6 left-6 right-6 bg-white border border-zinc-200 p-5">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-zinc-500 mb-3">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#0047FF]" /> Live extraction
              </div>
              <pre className="font-mono text-[11px] leading-relaxed text-zinc-700 overflow-hidden">
{`{
  "doc_type": "claim",
  "claim_number": "CLM-8821",
  "claimant": "A. Patterson",
  "amount": "$12,400.00",
  "status": "approved"
}`}
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* LOGO STRIP */}
      <section className="border-b border-zinc-200">
        <div className="max-w-[1400px] mx-auto px-6 lg:px-12 py-8 flex flex-wrap items-center gap-10 text-zinc-400">
          <div className="text-xs uppercase tracking-[0.2em] font-semibold mr-4">Trusted by teams at</div>
          {["NORTHWIND", "CONTOSO RE", "ATLAS INS", "MERIDIAN", "VANGUARD CO", "FIRST CLAIMS"].map((n) => (
            <span key={n} className="font-display tracking-tight text-sm font-medium">{n}</span>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="border-b border-zinc-200">
        <div className="max-w-[1400px] mx-auto grid grid-cols-12 gap-0">
          <div className="col-span-12 lg:col-span-4 border-r border-zinc-200 p-12 lg:p-16">
            <div className="text-xs uppercase tracking-[0.2em] font-semibold text-zinc-500 mb-6">§ 02 — Capabilities</div>
            <h2 className="font-display text-4xl lg:text-5xl tracking-tighter leading-none font-medium mb-6">
              Built for high-stakes document review.
            </h2>
            <p className="text-zinc-600 leading-relaxed">
              Every extraction is auditable, every JSON field is traceable, and every workflow can be reviewed by a human-in-the-loop.
            </p>
          </div>
          <div className="col-span-12 lg:col-span-8 grid grid-cols-1 md:grid-cols-2">
            {[
              { icon: FileText, title: "Multi-format intake", desc: "PDFs, scans, photos, text — uploaded via drag-and-drop or API." },
              { icon: Zap, title: "Claude Sonnet 4.5", desc: "State-of-the-art reasoning for messy, unstructured forms." },
              { icon: Database, title: "Structured JSON", desc: "Schema-aware extraction for claims, policies, invoices." },
              { icon: Shield, title: "Audit trail", desc: "Every action logged. Soft-deletes. No silent overwrites." },
              { icon: BarChart3, title: "Operational dashboards", desc: "Throughput, accuracy, queue health — at a glance." },
              { icon: CheckCircle2, title: "Risk flags", desc: "Surfaces missing data, anomalies, action items." },
            ].map((f, i) => (
              <div key={i} className="p-10 border-b border-zinc-200 md:[&:nth-child(odd)]:border-r md:[&:nth-child(odd)]:border-zinc-200 hover:bg-zinc-50 transition-colors">
                <f.icon className="w-5 h-5 mb-6 text-[#0047FF]" />
                <h3 className="font-display text-xl tracking-tight font-medium mb-3">{f.title}</h3>
                <p className="text-sm text-zinc-600 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WORKFLOW */}
      <section id="workflow" className="border-b border-zinc-200 bg-zinc-50">
        <div className="max-w-[1400px] mx-auto grid grid-cols-12 gap-0">
          <div className="col-span-12 lg:col-span-7 p-12 lg:p-16 border-r border-zinc-200">
            <div className="text-xs uppercase tracking-[0.2em] font-semibold text-zinc-500 mb-6">§ 03 — Workflow</div>
            <h2 className="font-display text-4xl lg:text-5xl tracking-tighter leading-none font-medium mb-12">
              Upload → Classify → Extract → Approve.
            </h2>
            <div className="space-y-0 border-t border-zinc-200">
              {[
                { n: "01", t: "Drop your documents", d: "Bulk upload PDFs and images. We index, hash, and stage them in encrypted object storage." },
                { n: "02", t: "Classify automatically", d: "Claude reads each doc, identifies type, confidence-scores the call." },
                { n: "03", t: "Extract structured fields", d: "Parties, dates, amounts, line items — to schema-faithful JSON." },
                { n: "04", t: "Review & ship", d: "Human-in-the-loop review with risk flags. Export to your downstream systems." },
              ].map((s) => (
                <div key={s.n} className="grid grid-cols-12 gap-6 py-8 border-b border-zinc-200">
                  <div className="col-span-2 font-mono text-sm text-[#0047FF]">{s.n}</div>
                  <div className="col-span-10">
                    <h3 className="font-display text-2xl tracking-tight font-medium mb-2">{s.t}</h3>
                    <p className="text-sm text-zinc-600 leading-relaxed max-w-xl">{s.d}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="col-span-12 lg:col-span-5 relative min-h-[420px]">
            <img src={FEATURES_IMG} alt="Structured data" className="absolute inset-0 w-full h-full object-cover" />
          </div>
        </div>
      </section>

      {/* TESTIMONIAL */}
      <section className="border-b border-zinc-200">
        <div className="max-w-[1400px] mx-auto grid grid-cols-12 gap-0">
          <div className="col-span-12 lg:col-span-4 relative min-h-[420px] border-r border-zinc-200">
            <img src={TESTI_IMG} alt="Customer" className="absolute inset-0 w-full h-full object-cover" />
          </div>
          <div className="col-span-12 lg:col-span-8 p-12 lg:p-20 flex flex-col justify-center">
            <div className="text-xs uppercase tracking-[0.2em] font-semibold text-zinc-500 mb-8">§ 04 — In the field</div>
            <blockquote className="font-display text-3xl lg:text-4xl tracking-tight leading-tight font-medium max-w-3xl">
              "We replaced three manual review steps with DocIntel. Our claims team now spends time on judgment calls, not data entry."
            </blockquote>
            <div className="mt-10 font-mono text-sm text-zinc-500">
              MAYA OKONKWO — VP OPERATIONS, MERIDIAN CLAIMS
            </div>
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="border-b border-zinc-200">
        <div className="max-w-[1400px] mx-auto px-6 lg:px-12 py-16 lg:py-24">
          <div className="grid grid-cols-12 gap-8 mb-12">
            <div className="col-span-12 lg:col-span-5">
              <div className="text-xs uppercase tracking-[0.2em] font-semibold text-zinc-500 mb-6">§ 05 — Pricing</div>
              <h2 className="font-display text-4xl lg:text-5xl tracking-tighter leading-none font-medium">
                Pay per document.<br />Scale without surprises.
              </h2>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 border-t border-l border-zinc-200">
            {[
              { name: "Starter", price: "$0", desc: "Try it", features: ["50 docs / mo", "Claude Sonnet 4.5", "Email support"], cta: "Start free" },
              { name: "Team", price: "$199", desc: "/ month", features: ["2,500 docs / mo", "Workspace + roles", "Priority queue", "API access"], cta: "Start trial", featured: true },
              { name: "Enterprise", price: "Custom", desc: "SLA-backed", features: ["Unlimited volume", "SOC2 / SSO", "Private deploy", "Dedicated CSM"], cta: "Contact sales" },
            ].map((p) => (
              <div key={p.name} className={`p-10 border-r border-b border-zinc-200 ${p.featured ? "bg-zinc-950 text-white" : ""}`}>
                <div className={`text-xs uppercase tracking-[0.2em] font-semibold mb-6 ${p.featured ? "text-[#0047FF]" : "text-zinc-500"}`}>
                  {p.name}
                </div>
                <div className="flex items-baseline gap-2 mb-8">
                  <span className="font-display text-5xl tracking-tighter font-medium">{p.price}</span>
                  <span className={`text-sm ${p.featured ? "text-zinc-400" : "text-zinc-500"}`}>{p.desc}</span>
                </div>
                <ul className="space-y-3 mb-10">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <CheckCircle2 className={`w-4 h-4 mt-0.5 ${p.featured ? "text-[#0047FF]" : "text-zinc-900"}`} />
                      <span className={p.featured ? "text-zinc-300" : "text-zinc-700"}>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to="/signup"
                  className={`block text-center py-3 text-sm transition-colors ${
                    p.featured
                      ? "bg-[#0047FF] hover:bg-[#0035CC] text-white"
                      : "border border-zinc-900 hover:bg-zinc-900 hover:text-white"
                  }`}
                  data-testid={`pricing-cta-${p.name.toLowerCase()}`}
                >
                  {p.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-zinc-950 text-zinc-400">
        <div className="max-w-[1400px] mx-auto px-6 lg:px-12 py-16 grid grid-cols-12 gap-8">
          <div className="col-span-12 lg:col-span-5">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-7 h-7 bg-[#0047FF] flex items-center justify-center">
                <span className="text-white font-mono text-xs font-bold">DI</span>
              </div>
              <span className="font-display font-semibold text-lg tracking-tight text-white">DocIntel</span>
            </div>
            <p className="text-sm max-w-sm leading-relaxed">
              AI document processing for insurance and enterprise workflows. Built for accuracy, audited by design.
            </p>
          </div>
          <div className="col-span-6 lg:col-span-2">
            <div className="text-xs uppercase tracking-[0.2em] text-zinc-500 mb-4">Product</div>
            <ul className="space-y-2 text-sm">
              <li><a href="#features" className="link-underline">Features</a></li>
              <li><a href="#pricing" className="link-underline">Pricing</a></li>
              <li><a href="#workflow" className="link-underline">Workflow</a></li>
            </ul>
          </div>
          <div className="col-span-6 lg:col-span-2">
            <div className="text-xs uppercase tracking-[0.2em] text-zinc-500 mb-4">Company</div>
            <ul className="space-y-2 text-sm">
              <li><a href="#" className="link-underline">About</a></li>
              <li><a href="#" className="link-underline">Careers</a></li>
              <li><a href="#" className="link-underline">Contact</a></li>
            </ul>
          </div>
          <div className="col-span-12 lg:col-span-3">
            <div className="text-xs uppercase tracking-[0.2em] text-zinc-500 mb-4">Compliance</div>
            <ul className="space-y-2 text-sm font-mono">
              <li>SOC 2 Type II</li>
              <li>HIPAA · GDPR · CCPA</li>
              <li>256-bit AES encryption</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-zinc-800">
          <div className="max-w-[1400px] mx-auto px-6 lg:px-12 py-6 flex justify-between items-center text-xs text-zinc-500 font-mono">
            <div>© 2026 DocIntel Labs</div>
            <div>v0.1.0 — built with precision</div>
          </div>
        </div>
      </footer>
    </div>
  );
}
