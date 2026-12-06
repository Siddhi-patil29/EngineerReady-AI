"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  MessageSquareCode,
  Wrench,
} from "lucide-react";
import { ENGINEERING_BRANCHES } from "@/data/branches";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function BranchesSection() {
  const [activeId, setActiveId] = useState(ENGINEERING_BRANCHES[0].id);
  const active =
    ENGINEERING_BRANCHES.find((branch) => branch.id === activeId) ??
    ENGINEERING_BRANCHES[0];

  return (
    <section
      id="branches"
      className="bg-slate-50/70 py-20 sm:py-24 border-b border-slate-200"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-electric-500">
            Multi-Discipline Coverage
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
            Engineered for every branch, not just software
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            Explore how EngineerReady AI adapts subject assessments, interview
            rubrics, and target roles across major engineering streams.
          </p>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          {/* Branch Selector List */}
          <div className="lg:col-span-4 flex flex-col gap-2">
            {ENGINEERING_BRANCHES.map((branch) => {
              const isSelected = branch.id === active.id;
              return (
                <button
                  key={branch.id}
                  type="button"
                  onClick={() => setActiveId(branch.id)}
                  className={cn(
                    "flex items-center justify-between rounded-xl border px-4 py-3.5 text-left transition-all cursor-pointer",
                    isSelected
                      ? "border-electric-500 bg-navy-900 text-white shadow-md dark:bg-electric-500/20 dark:border-electric-400"
                      : "border-slate-200 bg-white text-navy-900 hover:border-slate-300 hover:bg-slate-50"
                  )}
                >
                  <div>
                    <span
                      className={cn(
                        "block font-mono text-[11px] font-semibold uppercase tracking-wider",
                        isSelected ? "text-electric-400" : "text-slate-500"
                      )}
                    >
                      {branch.code}
                    </span>
                    <span className="text-sm font-semibold">
                      {branch.shortName}
                    </span>
                  </div>
                  <ArrowRight
                    className={cn(
                      "h-4 w-4 transition-transform",
                      isSelected
                        ? "text-electric-400 translate-x-0.5"
                        : "text-slate-400"
                    )}
                  />
                </button>
              );
            })}
          </div>

          {/* Branch Details Panel */}
          <div className="lg:col-span-8">
            <div className="h-full rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-slate-100">
                  <div>
                    <Badge variant="electric" className="mb-2 font-mono">
                      {active.code} Specialization
                    </Badge>
                    <h3 className="text-2xl font-bold text-navy-900">
                      {active.name}
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-600">
                      {active.tagline}
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-navy-900 mb-3">
                      <BookOpen className="h-4 w-4 text-electric-500" />
                      Core Subjects Covered
                    </div>
                    <ul className="space-y-2">
                      {active.coreSubjects.map((subject) => (
                        <li
                          key={subject}
                          className="text-sm text-slate-700 flex items-center gap-2"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-electric-500 shrink-0" />
                          {subject}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-navy-900 mb-3">
                      <Briefcase className="h-4 w-4 text-electric-500" />
                      Target Job Roles
                    </div>
                    <ul className="space-y-2">
                      {active.targetRoles.map((role) => (
                        <li
                          key={role}
                          className="text-sm text-slate-700 flex items-center gap-2"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-navy-900 dark:bg-electric-400 shrink-0" />
                          {role}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-navy-900 mb-2">
                      <MessageSquareCode className="h-4 w-4 text-electric-500" />
                      Interview Evaluation Focus
                    </div>
                    <p className="text-sm leading-relaxed text-slate-700">
                      {active.interviewFocus}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-navy-900 mb-3">
                      <Wrench className="h-4 w-4 text-electric-500" />
                      Tools & Industry Standards
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {active.toolsAndStandards.map((tool) => (
                        <span
                          key={tool}
                          className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs text-slate-700"
                        >
                          {tool}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-7 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-slate-500">
                  Ready to set <strong className="text-navy-900">{active.code}</strong> as your primary track?
                </p>
                <Button variant="electric" size="sm" asChild>
                  <Link href={`/signup?branch=${active.id}`}>
                    Start {active.code} Track
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
