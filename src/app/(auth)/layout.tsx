import Link from "next/link";
import { ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";

const AUTH_HIGHLIGHTS = [
  "Branch-specific prep across CSE, ECE, EE, Mechanical, Civil & Chemical",
  "Structured mock interviews, ATS resume audits & technical tests",
  "Server-secured AI workflows and private student progress storage",
];

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen grid lg:grid-cols-12">
      {/* Left Brand Panel */}
      <aside className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-navy-900 bg-navy-grid p-10 text-white border-r border-white/10">
        <div>
          <BrandLogo variant="light" />
          <div className="mt-14 space-y-5">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-electric-400">
              Engineering Career OS
            </p>
            <h1 className="text-3xl font-bold leading-tight tracking-tight">
              Build measurable readiness before your next technical round.
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              A focused career preparation workspace designed specifically for
              undergraduate and graduate engineering students.
            </p>
          </div>

          <ul className="mt-8 space-y-3.5">
            {AUTH_HIGHLIGHTS.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-sm text-slate-200"
              >
                <CheckCircle2 className="h-4 w-4 text-electric-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-white">
            <ShieldCheck className="h-4 w-4 text-electric-400" />
            Protected Authentication & RLS
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Powered by Supabase Auth with PostgreSQL Row Level Security. API
            credentials remain strictly server-side.
          </p>
        </div>
      </aside>

      {/* Right Form Panel */}
      <main className="lg:col-span-7 flex flex-col justify-between bg-slate-50/50 px-4 py-8 sm:px-8 lg:px-14">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <BrandLogo />
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-navy-900 transition-colors ml-auto"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to home
          </Link>
        </div>

        <div className="mx-auto w-full max-w-md py-8">{children}</div>

        <div className="text-center text-xs text-slate-500">
          Need to inspect the workspace first?{" "}
          <Link
            href="/dashboard"
            className="font-semibold text-electric-500 hover:underline"
          >
            Open Dashboard Preview
          </Link>
        </div>
      </main>
    </div>
  );
}
