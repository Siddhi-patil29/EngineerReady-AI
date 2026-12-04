"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export interface CompetencyDimension {
  label: string;
  targetWeight: number;
  currentBaseline: number;
  description: string;
}

interface ReadinessChartProps {
  dimensions: CompetencyDimension[];
  branchCode: string;
}

export function ReadinessChart({
  dimensions,
  branchCode,
}: ReadinessChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <span className="text-slate-600">
          Target hiring competency weights for{" "}
          <strong className="text-navy-900">{branchCode}</strong>
        </span>
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-slate-600">
            <span className="h-2.5 w-2.5 rounded-sm bg-electric-500" />
            Target Role Weight
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-600">
            <span className="h-2.5 w-2.5 rounded-sm bg-navy-900" />
            Your Recorded Score
          </span>
        </div>
      </div>

      <div className="space-y-3.5">
        {dimensions.map((item, idx) => {
          const isHovered = hoveredIndex === idx;
          return (
            <div
              key={item.label}
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
              className={cn(
                "rounded-xl border p-3.5 transition-colors",
                isHovered
                  ? "border-blue-200 bg-electric-50/40"
                  : "border-slate-200/80 bg-slate-50/50"
              )}
            >
              <div className="flex items-center justify-between gap-2 text-xs mb-2">
                <span className="font-semibold text-navy-900">
                  {item.label}
                </span>
                <span className="font-mono text-[11px] text-slate-500">
                  Target {item.targetWeight}% • Recorded {item.currentBaseline}%
                </span>
              </div>

              <div className="relative h-3 w-full overflow-hidden rounded-full bg-slate-200/80">
                {/* Target Role Benchmark Bar */}
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-electric-500/25 border-r-2 border-electric-500 transition-all duration-300"
                  style={{ width: `${item.targetWeight}%` }}
                />
                {/* Current Recorded Student Score */}
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-navy-900 transition-all duration-300"
                  style={{ width: `${item.currentBaseline}%` }}
                />
              </div>

              <p className="mt-2 text-[11px] text-slate-500">
                {item.description}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
