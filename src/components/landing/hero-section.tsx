"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ENGINEERING_BRANCHES } from "@/data/branches";
import { cn } from "@/lib/utils";

const HERO_PREVIEW_BRANCHES = ENGINEERING_BRANCHES.slice(0, 4);

export function HeroSection() {
  const [selectedId, setSelectedId] = useState(HERO_PREVIEW_BRANCHES[0].id);
  const activeBranch =
    HERO_PREVIEW_BRANCHES.find((b) => b.id === selectedId) ??
    HERO_PREVIEW_BRANCHES[0];

  return (
    <section className="relative overflow-hidden border-b border-slate-200 bg-white bg-engineering-grid">
      {/* Subtle architectural gradient wash */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-electric-50/70 via-white/40 to-transparent dark:from-electric-500/15 dark:via-navy-900/20 dark:to-transparent"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-22 lg:px-8 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Core Positioning */}
          <div className="lg:col-span-6 space-y-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-electric-50 px-3.5 py-1.5 text-xs font-semibold text-blue-700 dark:border-blue-500/30 dark:text-blue-300">
              <Sparkles className="h-3.5 w-3.5 text-electric-500" />
              Built for All Engineering Disciplines
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-navy-900 sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
              From Campus Engineer to{" "}
              <span className="text-electric-500">Industry-Ready</span>{" "}
              Candidate.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              EngineerReady AI unifies communication coaching, branch-specific
              mock interviews, ATS engineering resumes, core technical tests,
              and placement roadmaps inside one structured career workspace.
            </p>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button variant="electric" size="lg" asChild>
                <Link href="/signup">
                  Get Started Free
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button variant="outline" size="lg" asChild>
                <Link href="/dashboard">Open Dashboard UI</Link>
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3 border-t border-slate-200/80">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                <Layers className="h-4 w-4 text-electric-500 shrink-0" />
                <span>8 Integrated Career Modules</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                <Cpu className="h-4 w-4 text-electric-500 shrink-0" />
                <span>10+ Engineering Branches</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                <ShieldCheck className="h-4 w-4 text-electric-500 shrink-0" />
                <span>Server-Secured AI Architecture</span>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Workspace Preview */}
          <div className="lg:col-span-6">
            <div className="relative rounded-2xl border border-slate-200 bg-navy-900 p-5 text-white shadow-2xl shadow-navy-900/15 sm:p-6">
              {/* Top Window Bar */}
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-600" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-600" />
                  <span className="h-2.5 w-2.5 rounded-full bg-electric-400" />
                  <span className="ml-2 font-mono text-xs text-slate-300">
                    workspace.engineerready.ai
                  </span>
                </div>
                <Badge className="border-white/15 bg-white/10 text-slate-200 text-[11px]">
                  Interactive Preview
                </Badge>
              </div>

              {/* Branch Selector */}
              <div className="mt-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                  Select an engineering track to preview prep focus
                </p>
                <div className="flex flex-wrap gap-2">
                  {HERO_PREVIEW_BRANCHES.map((branch) => {
                    const active = branch.id === activeBranch.id;
                    return (
                      <button
                        key={branch.id}
                        type="button"
                        onClick={() => setSelectedId(branch.id)}
                        className={cn(
                          "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                          active
                            ? "bg-electric-500 text-white shadow-sm"
                            : "bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white border border-white/10"
                        )}
                      >
                        {branch.code}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Branch Diagnostic Preview */}
              <div className="mt-5 rounded-xl border border-white/10 bg-navy-800/80 p-4 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-mono text-electric-400">
                      {activeBranch.code} Track
                    </p>
                    <h3 className="text-base font-semibold text-white mt-0.5">
                      {activeBranch.name}
                    </h3>
                  </div>
                  <span className="rounded-md bg-emerald-500/15 px-2 py-1 text-[11px] font-medium text-emerald-300 border border-emerald-500/20">
                    Core + Software
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-slate-300">
                  {activeBranch.interviewFocus}
                </p>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div className="rounded-lg bg-navy-900/70 p-3 border border-white/5">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-2">
                      Core Subjects
                    </p>
                    <ul className="space-y-1.5">
                      {activeBranch.coreSubjects.slice(0, 3).map((subj) => (
                        <li
                          key={subj}
                          className="flex items-center gap-1.5 text-xs text-slate-200"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-electric-400 shrink-0" />
                          <span className="truncate">{subj}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-lg bg-navy-900/70 p-3 border border-white/5">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-2">
                      Target Roles
                    </p>
                    <ul className="space-y-1.5">
                      {activeBranch.targetRoles.slice(0, 3).map((role) => (
                        <li
                          key={role}
                          className="flex items-center gap-1.5 text-xs text-slate-200"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-electric-400 shrink-0" />
                          <span className="truncate">{role}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Bottom Status Strip */}
              <div className="mt-4 flex items-center justify-between text-[11px] text-slate-400">
                <span>Sample curriculum configuration • Phase 1 UI</span>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1 font-medium text-electric-400 hover:text-blue-300"
                >
                  Inspect Dashboard
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
