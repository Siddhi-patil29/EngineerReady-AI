import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Cpu, Layers, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { ENGINEERING_BRANCHES } from "@/data/branches";
import { MODULE_STATUS_LABELS, PLATFORM_MODULES } from "@/data/modules";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About EngineerReady AI",
  description:
    "Mission, supported engineering disciplines, AI architecture principles, and module maturity across EngineerReady AI.",
};

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 bg-slate-50/70 py-14 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 shadow-xs space-y-5">
            <Badge variant="electric" className="font-mono">
              About EngineerReady AI
            </Badge>
            <h1 className="text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
              Structured placement &amp; career preparation for every
              engineering discipline.
            </h1>
            <p className="text-base leading-relaxed text-slate-600 max-w-3xl">
              Most career preparation tools focus exclusively on software coding
              interviews while overlooking Mechanical, Civil, Electrical,
              ENTC, Instrumentation, Automation &amp; Robotics, and Chemical
              engineering students. EngineerReady AI combines domain-calibrated
              assessments, structured communication drills, ATS resume checks,
              and placement tracking into one disciplined workspace.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button variant="electric" asChild>
                <Link href="/dashboard">
                  Explore Student Workspace
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/contact">Contact &amp; Feedback</Link>
              </Button>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
              <Cpu className="h-6 w-6 text-electric-500" />
              <h2 className="text-base font-bold text-navy-900">
                10+ Disciplines + Custom Tracks
              </h2>
              <p className="text-xs leading-relaxed text-slate-600">
                Covers {ENGINEERING_BRANCHES.map((b) => b.code).join(", ")}, plus
                custom branch entry for specialized honors or interdisciplinary
                programs.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
              <ShieldCheck className="h-6 w-6 text-electric-500" />
              <h2 className="text-base font-bold text-navy-900">
                Server-Secured AI &amp; Privacy
              </h2>
              <p className="text-xs leading-relaxed text-slate-600">
                All Gemini API keys stay strictly on the server. Student profiles,
                transcripts, test results, and resumes are isolated per account via
                Supabase Row-Level Security.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
              <Layers className="h-6 w-6 text-electric-500" />
              <h2 className="text-base font-bold text-navy-900">
                Honest Status Labeling
              </h2>
              <p className="text-xs leading-relaxed text-slate-600">
                Modules are labeled transparently as <strong>Available</strong>,{" "}
                <strong>Beta</strong>, or <strong>Coming Soon</strong> based on
                verified feature readiness—with no simulated user scores.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-8 space-y-5">
            <h2 className="text-xl font-bold text-navy-900">
              Current Module Status Directory
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {PLATFORM_MODULES.map((mod) => (
                <Link
                  key={mod.slug}
                  href={`/dashboard/${mod.slug}`}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 hover:border-blue-300 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-electric-500 shrink-0" />
                      <span className="text-sm font-bold text-navy-900">
                        {mod.title}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{mod.description}</p>
                  </div>
                  <Badge
                    variant={
                      mod.status === "available"
                        ? "success"
                        : mod.status === "beta"
                          ? "electric"
                          : "secondary"
                    }
                    className="shrink-0 font-mono text-[11px]"
                  >
                    {MODULE_STATUS_LABELS[mod.status]}
                  </Badge>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
