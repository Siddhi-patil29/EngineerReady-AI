"use client";

import { useState } from "react";
import type {
  PillarMetric,
  ReadinessTier,
  TrajectoryPoint,
} from "@/lib/analytics/compute";
import { cn } from "@/lib/utils";

export function ReadinessGauge({
  score,
  tier,
}: {
  score: number;
  tier: ReadinessTier;
}) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const ringColor =
    tier === "Placement Ready"
      ? "stroke-emerald-500"
      : tier === "Competitive"
        ? "stroke-electric-500"
        : tier === "Developing"
          ? "stroke-amber-500"
          : "stroke-slate-400";

  return (
    <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
      <svg
        viewBox="0 0 132 132"
        className="h-full w-full -rotate-90"
        aria-label={`Readiness Index ${clamped} out of 100`}
      >
        <circle
          cx="66"
          cy="66"
          r={radius}
          fill="none"
          strokeWidth="12"
          className="stroke-slate-200"
        />
        <circle
          cx="66"
          cy="66"
          r={radius}
          fill="none"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className={cn("transition-all duration-700", ringColor)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-3xl font-bold text-navy-900 leading-none">
          {clamped}
        </span>
        <span className="mt-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          / 100 Index
        </span>
      </div>
    </div>
  );
}

export function CompetencyRadarChart({
  pillars,
}: {
  pillars: PillarMetric[];
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const cx = 170;
  const cy = 148;
  const maxR = 94;
  const count = pillars.length || 5;

  function pointAt(index: number, pct: number): { x: number; y: number } {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    const r = (Math.max(0, Math.min(100, pct)) / 100) * maxR;
    return {
      x: Math.round((cx + r * Math.cos(angle)) * 10) / 10,
      y: Math.round((cy + r * Math.sin(angle)) * 10) / 10,
    };
  }

  function labelAt(index: number): { x: number; y: number; anchor: "start" | "middle" | "end" } {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    const r = maxR + 24;
    const x = Math.round((cx + r * Math.cos(angle)) * 10) / 10;
    const y = Math.round((cy + r * Math.sin(angle)) * 10) / 10;
    const cos = Math.cos(angle);
    const anchor = cos > 0.25 ? "start" : cos < -0.25 ? "end" : "middle";
    return { x, y, anchor };
  }

  const rings = [25, 50, 75, 100];
  const benchmarkPolygon = pillars
    .map((p, idx) => {
      const pt = pointAt(idx, p.benchmarkTarget);
      return `${pt.x},${pt.y}`;
    })
    .join(" ");

  const studentPolygon = pillars
    .map((p, idx) => {
      const pt = pointAt(idx, p.score);
      return `${pt.x},${pt.y}`;
    })
    .join(" ");

  const activePillar = hoveredIdx !== null ? pillars[hoveredIdx] : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-slate-600">
            <span className="h-2.5 w-2.5 rounded-sm bg-navy-900" />
            Your Score
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-600">
            <span className="h-2.5 w-2.5 rounded-sm border border-electric-500 bg-electric-500/20" />
            Target Role Benchmark
          </span>
        </div>
        <span className="font-mono text-[11px] text-slate-500">
          Hover vertices to inspect
        </span>
      </div>

      <div className="flex justify-center">
        <svg
          viewBox="0 0 340 295"
          className="h-auto w-full max-w-[360px]"
          role="img"
          aria-label="5-pillar engineering readiness radar chart"
        >
          {/* Reference Concentric Polygons */}
          {rings.map((ring) => {
            const pts = pillars
              .map((_, idx) => {
                const pt = pointAt(idx, ring);
                return `${pt.x},${pt.y}`;
              })
              .join(" ");
            return (
              <polygon
                key={ring}
                points={pts}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="1"
                strokeDasharray={ring === 100 ? undefined : "3 3"}
              />
            );
          })}

          {/* Axis Lines */}
          {pillars.map((p, idx) => {
            const edge = pointAt(idx, 100);
            return (
              <line
                key={p.key}
                x1={cx}
                y1={cy}
                x2={edge.x}
                y2={edge.y}
                stroke="#e2e8f0"
                strokeWidth="1"
              />
            );
          })}

          {/* Target Role Benchmark Polygon */}
          <polygon
            points={benchmarkPolygon}
            fill="rgba(59, 130, 246, 0.14)"
            stroke="#3b82f6"
            strokeWidth="1.75"
            strokeDasharray="4 3"
          />

          {/* Student Readiness Polygon */}
          <polygon
            points={studentPolygon}
            fill="rgba(15, 23, 42, 0.24)"
            stroke="#0f172a"
            strokeWidth="2.25"
          />

          {/* Interactive Vertices & Labels */}
          {pillars.map((p, idx) => {
            const pt = pointAt(idx, p.score);
            const lbl = labelAt(idx);
            const isHovered = hoveredIdx === idx;
            return (
              <g
                key={p.key}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 6 : 4.2}
                  fill={isHovered ? "#3b82f6" : "#0f172a"}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
                <text
                  x={lbl.x}
                  y={lbl.y}
                  textAnchor={lbl.anchor}
                  dominantBaseline="middle"
                  className={cn(
                    "fill-slate-700 text-[10px] font-semibold",
                    isHovered && "fill-electric-500"
                  )}
                >
                  {p.shortLabel} ({p.score}%)
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs">
        {activePillar ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-semibold text-navy-900">
                {activePillar.label}
              </span>
              <span className="ml-2 text-slate-500">
                ({activePillar.detail})
              </span>
            </div>
            <span className="font-mono font-semibold text-electric-500">
              {activePillar.score}% vs {activePillar.benchmarkTarget}% target
            </span>
          </div>
        ) : (
          <span className="text-slate-600">
            Weighted across Technical (30%), Communication (20%), ATS Resume
            (20%), Aptitude (15%), and Execution (15%).
          </span>
        )}
      </div>
    </div>
  );
}

const KIND_LABELS: Record<TrajectoryPoint["kind"], string> = {
  communication: "Communication",
  interview: "Interview",
  test: "Mock Test",
  resume: "Resume ATS",
  roadmap: "Roadmap",
};

const KIND_COLORS: Record<TrajectoryPoint["kind"], string> = {
  communication: "bg-sky-100 text-sky-800 border-sky-200",
  interview: "bg-indigo-100 text-indigo-800 border-indigo-200",
  test: "bg-emerald-100 text-emerald-800 border-emerald-200",
  resume: "bg-amber-100 text-amber-800 border-amber-200",
  roadmap: "bg-slate-100 text-slate-700 border-slate-200",
};

export function TrajectoryChart({
  trajectory,
}: {
  trajectory: TrajectoryPoint[];
}) {
  const [filterKind, setFilterKind] = useState<
    "all" | TrajectoryPoint["kind"]
  >("all");
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const filtered =
    filterKind === "all"
      ? trajectory
      : trajectory.filter((pt) => pt.kind === filterKind);

  const width = 520;
  const height = 210;
  const padL = 34;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const coords = filtered.map((pt, idx) => {
    const x =
      filtered.length <= 1
        ? padL + plotW / 2
        : padL + (idx / (filtered.length - 1)) * plotW;
    const y = padT + plotH - (Math.max(0, Math.min(100, pt.score)) / 100) * plotH;
    return { x, y, pt };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x} ${c.y}`)
    .join(" ");

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x} ${padT + plotH} L ${coords[0].x} ${padT + plotH} Z`
      : "";

  const activePoint =
    activeIdx !== null && coords[activeIdx] ? coords[activeIdx].pt : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        {(["all", "communication", "interview", "test", "resume", "roadmap"] as const).map(
          (k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setFilterKind(k);
                setActiveIdx(null);
              }}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                filterKind === k
                  ? "border-navy-900 bg-navy-900 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              )}
            >
              {k === "all" ? `All (${trajectory.length})` : KIND_LABELS[k]}
            </button>
          )
        )}
      </div>

      {coords.length === 0 ? (
        <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center text-xs text-slate-500">
          No chronological sessions logged in this category yet. Complete a{" "}
          {filterKind === "all" ? "session" : KIND_LABELS[filterKind]} activity to plot trend growth.
        </div>
      ) : (
        <div className="space-y-2">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-auto w-full"
            role="img"
            aria-label="Performance score trajectory over time"
          >
            {[0, 25, 50, 75, 100].map((tick) => {
              const y = padT + plotH - (tick / 100) * plotH;
              return (
                <g key={tick}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={width - padR}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padL - 6}
                    y={y}
                    textAnchor="end"
                    dominantBaseline="middle"
                    className="fill-slate-400 font-mono text-[10px]"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {areaPath && (
              <path d={areaPath} fill="rgba(59, 130, 246, 0.12)" />
            )}

            {coords.length > 1 && (
              <path
                d={linePath}
                fill="none"
                stroke="#3b82f6"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {coords.map((c, idx) => {
              const isSelected = activeIdx === idx;
              return (
                <g
                  key={c.pt.id}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => setActiveIdx(idx)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={isSelected ? 6 : 4.5}
                    fill={isSelected ? "#0f172a" : "#3b82f6"}
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  {(idx === 0 ||
                    idx === coords.length - 1 ||
                    (coords.length <= 6 && idx % 1 === 0) ||
                    (coords.length > 6 && idx === Math.floor(coords.length / 2))) && (
                    <text
                      x={c.x}
                      y={height - 10}
                      textAnchor="middle"
                      className="fill-slate-500 font-mono text-[10px]"
                    >
                      {c.pt.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs">
            {activePoint ? (
              <>
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                      KIND_COLORS[activePoint.kind]
                    )}
                  >
                    {KIND_LABELS[activePoint.kind]}
                  </span>
                  <span className="font-semibold text-navy-900 truncate">
                    {activePoint.title}
                  </span>
                  <span className="text-slate-500 shrink-0">
                    ({activePoint.label})
                  </span>
                </div>
                <span className="font-mono font-bold text-navy-900">
                  {activePoint.score} / 100
                </span>
              </>
            ) : (
              <span className="text-slate-600">
                Showing {coords.length} scored checkpoint
                {coords.length === 1 ? "" : "s"}. Hover or click any data point
                for details.
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
