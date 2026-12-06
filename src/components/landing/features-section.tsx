"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2, Play } from "lucide-react";
import {
  MODULE_STATUS_LABELS,
  PLATFORM_MODULES,
  type PlatformModule,
} from "@/data/modules";
import { ModuleIcon } from "@/components/shared/module-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const CATEGORIES: Array<"All" | PlatformModule["category"]> = [
  "All",
  "Communication",
  "Technical Prep",
  "Career Strategy",
  "Intelligence",
];

const FEATURE_DEMOS = [
  {
    id: "communication",
    tab: "Communication Rubric",
    title: "Structured STAR & Technical Clarity Feedback",
    href: "/dashboard/communication-coach",
    summary:
      "Speak or type your answer; the backend measures word count, detects filler words, evaluates Clarity, Structure, and Technical Precision, and drafts an executive rewrite.",
    metrics: [
      { label: "Clarity & Conciseness", value: "84 / 100" },
      { label: "STAR Structure", value: "79 / 100" },
      { label: "Filler Words Detected", value: "2 fillers" },
    ],
    note: "Sample rubric illustration — your dashboard reflects only your actual recorded drills.",
  },
  {
    id: "resume",
    tab: "ATS & Templates",
    title: "Engineering Resume ATS Audit & Multi-Template Export",
    href: "/dashboard/resume-builder",
    summary:
      "Import an existing PDF/DOCX/TXT resume or edit sections live across 8 clean templates, compare keywords against target roles, and export cleanly.",
    metrics: [
      { label: "Keyword Coverage", value: "Matched vs Missing" },
      { label: "Impact Verbs", value: "AI Bullet Rewrite" },
      { label: "Export Format", value: "Print & PDF Sheet" },
    ],
    note: "Supports software, VLSI, CAD/mechanical, chemical, civil, and robotics portfolios.",
  },
  {
    id: "tests",
    tab: "Timed Mock Exams",
    title: "Branch-Specific MCQs, Aptitude & Topic Accuracy",
    href: "/dashboard/mock-tests",
    summary:
      "Configure 5–30 question timed assessments across Core Branch Subjects, Quantitative Aptitude, Logical/Verbal Reasoning, or Full Placement Mocks.",
    metrics: [
      { label: "Grading Mode", value: "Server-Scored" },
      { label: "Per-Topic Split", value: "Accuracy %" },
      { label: "Post-Test Guide", value: "Study Prescription" },
    ],
    note: "Stores full attempt history and feeds weak topics directly into Performance Analytics.",
  },
];

export function FeaturesSection() {
  const [selectedCategory, setSelectedCategory] =
    useState<(typeof CATEGORIES)[number]>("All");
  const [activeDemoId, setActiveDemoId] = useState(FEATURE_DEMOS[0].id);

  const visibleModules =
    selectedCategory === "All"
      ? PLATFORM_MODULES
      : PLATFORM_MODULES.filter((mod) => mod.category === selectedCategory);

  const activeDemo =
    FEATURE_DEMOS.find((d) => d.id === activeDemoId) ?? FEATURE_DEMOS[0];

  return (
    <section id="features" className="bg-slate-50/70 py-20 sm:py-24 border-b border-slate-200">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-electric-500">
              Platform Architecture
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
              Eight specialized modules built for technical placement readiness
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              Instead of disconnected prep tools, EngineerReady AI organizes
              communication, technical assessment, resume engineering, and career
              analytics into one cohesive workflow.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                  selectedCategory === category
                    ? "bg-navy-900 text-white shadow-xs dark:bg-electric-500 dark:text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-navy-900 dark:hover:bg-navy-800"
                )}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visibleModules.map((mod) => (
            <Link
              key={mod.slug}
              href={`/dashboard/${mod.slug}`}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-electric-50 text-electric-500 border border-blue-100 transition-colors group-hover:bg-electric-500 group-hover:text-white">
                    <ModuleIcon name={mod.iconName} className="h-5 w-5" />
                  </div>
                  <Badge
                    variant={
                      mod.status === "available"
                        ? "success"
                        : mod.status === "beta"
                          ? "electric"
                          : "secondary"
                    }
                    className="text-[11px] font-mono"
                  >
                    {MODULE_STATUS_LABELS[mod.status]}
                  </Badge>
                </div>

                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {mod.category}
                </p>
                <h3 className="mt-1 text-base font-bold text-navy-900 group-hover:text-electric-500 transition-colors">
                  {mod.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {mod.description}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100">
                <ul className="space-y-1.5 mb-4">
                  {mod.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-xs text-slate-600"
                    >
                      <span className="mt-1.5 h-1 w-1 rounded-full bg-electric-500 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-navy-900 group-hover:text-electric-500">
                  {mod.status === "coming_soon"
                    ? "Preview module scope"
                    : mod.status === "beta"
                      ? "Try beta module"
                      : "Open module"}
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* Interactive Feature Demonstrations Preview */}
        <div className="mt-14 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-slate-100 pb-5">
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-electric-500">
                <Play className="h-3.5 w-3.5" />
                Interactive Workflow Walkthrough
              </p>
              <h3 className="mt-1 text-xl font-bold text-navy-900">
                See how EngineerReady AI evaluates your preparation
              </h3>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {FEATURE_DEMOS.map((demo) => (
                <button
                  key={demo.id}
                  type="button"
                  onClick={() => setActiveDemoId(demo.id)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                    activeDemo.id === demo.id
                      ? "bg-electric-500 text-white"
                      : "border border-slate-200 bg-slate-50 text-slate-600 hover:text-navy-900"
                  )}
                >
                  {demo.tab}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 space-y-3">
              <h4 className="text-lg font-bold text-navy-900">
                {activeDemo.title}
              </h4>
              <p className="text-sm leading-relaxed text-slate-600">
                {activeDemo.summary}
              </p>
              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                {activeDemo.note}
              </p>
              <div className="pt-1">
                <Button variant="electric" size="sm" asChild>
                  <Link href={activeDemo.href}>
                    Try {activeDemo.tab}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </div>

            <div className="lg:col-span-6 grid gap-3 sm:grid-cols-3">
              {activeDemo.metrics.map((metric) => (
                <div
                  key={metric.label}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    {metric.label}
                  </p>
                  <p className="mt-2 font-mono text-sm font-bold text-navy-900">
                    {metric.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
