import Link from "next/link";
import { BrandLogo } from "@/components/layout/brand-logo";
import { PLATFORM_MODULES } from "@/data/modules";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-navy-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-4 lg:col-span-2">
            <BrandLogo variant="light" />
            <p className="text-sm leading-relaxed text-slate-400 max-w-sm">
              Structured interview, communication, resume, and technical
              readiness platform designed for engineering students across every
              discipline.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Available &amp; Beta Modules Active
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">
              Core Modules
            </h4>
            <ul className="space-y-2.5 text-sm">
              {PLATFORM_MODULES.slice(0, 4).map((mod) => (
                <li key={mod.slug}>
                  <Link
                    href={`/dashboard/${mod.slug}`}
                    className="text-slate-400 transition-colors hover:text-white"
                  >
                    {mod.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">
              Strategy &amp; Insights
            </h4>
            <ul className="space-y-2.5 text-sm">
              {PLATFORM_MODULES.slice(4).map((mod) => (
                <li key={mod.slug}>
                  <Link
                    href={`/dashboard/${mod.slug}`}
                    className="text-slate-400 transition-colors hover:text-white"
                  >
                    {mod.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">
              Company &amp; Trust
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  href="/about"
                  className="text-slate-400 transition-colors hover:text-white"
                >
                  About EngineerReady AI
                </Link>
              </li>
              <li>
                <Link
                  href="/help"
                  className="text-slate-400 transition-colors hover:text-white"
                >
                  Help &amp; FAQ
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="text-slate-400 transition-colors hover:text-white"
                >
                  Contact &amp; Feedback
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="text-slate-400 transition-colors hover:text-white"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="text-slate-400 transition-colors hover:text-white"
                >
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} EngineerReady AI. Built with Next.js,
            Tailwind CSS, shadcn/ui, and Supabase.
          </p>
          <p className="font-mono text-[11px] text-slate-400">
            10+ Engineering Disciplines • Custom Branch Support
          </p>
        </div>
      </div>
    </footer>
  );
}
