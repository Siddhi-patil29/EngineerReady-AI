"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PLATFORM_MODULES, type PlatformModule } from "@/data/modules";
import { ModuleIcon } from "@/components/shared/module-icon";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const CATEGORIES: Array<"All" | PlatformModule["category"]> = [
  "All",
  "Communication",
  "Technical Prep",
  "Career Strategy",
  "Intelligence",
];

export function FeaturesSection() {
  const [selectedCategory, setSelectedCategory] =
    useState<(typeof CATEGORIES)[number]>("All");

  const visibleModules =
    selectedCategory === "All"
      ? PLATFORM_MODULES
      : PLATFORM_MODULES.filter((mod) => mod.category === selectedCategory);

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
                    ? "bg-navy-900 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-navy-900"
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
                    variant={mod.status === "live" ? "success" : "secondary"}
                    className="text-[11px] font-mono"
                  >
                    {mod.phaseLabel}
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
                  {mod.status === "live" ? "Open live module" : "View module roadmap"}
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
