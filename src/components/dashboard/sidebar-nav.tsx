"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Settings, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { MODULE_STATUS_LABELS, PLATFORM_MODULES } from "@/data/modules";
import { ModuleIcon } from "@/components/shared/module-icon";
import { cn } from "@/lib/utils";

interface SidebarNavProps {
  onNavigate?: () => void;
}

export function SidebarNav({ onNavigate }: SidebarNavProps) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col bg-navy-900 text-slate-300">
      <div className="flex h-16 items-center border-b border-white/10 px-5">
        <BrandLogo variant="light" href="/dashboard" />
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {/* Workspace Overview */}
        <div>
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Workspace
          </p>
          <Link
            href="/dashboard"
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              pathname === "/dashboard"
                ? "bg-electric-500 text-white shadow-sm"
                : "text-slate-300 hover:bg-white/8 hover:text-white"
            )}
          >
            <LayoutDashboard className="h-4 w-4 shrink-0" />
            <span>Overview</span>
          </Link>
        </div>

        {/* 8 Core Modules */}
        <div>
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Career Modules
          </p>
          <nav className="space-y-1" aria-label="Dashboard Modules">
            {PLATFORM_MODULES.map((mod) => {
              const href = `/dashboard/${mod.slug}`;
              const isActive = pathname === href;

              return (
                <Link
                  key={mod.slug}
                  href={href}
                  onClick={onNavigate}
                  className={cn(
                    "group flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-electric-500 text-white shadow-sm"
                      : "text-slate-300 hover:bg-white/8 hover:text-white"
                  )}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <ModuleIcon
                      name={mod.iconName}
                      className={cn(
                        "h-4 w-4 shrink-0",
                        isActive
                          ? "text-white"
                          : "text-slate-400 group-hover:text-electric-400"
                      )}
                    />
                    <span className="truncate">{mod.shortTitle}</span>
                  </span>
                  <span
                    className={cn(
                      "rounded px-1.5 py-0.5 font-mono text-[10px]",
                      isActive
                        ? "bg-white/20 text-white"
                        : mod.status === "available"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : mod.status === "beta"
                            ? "bg-electric-500/25 text-blue-300"
                            : "bg-white/5 text-slate-400"
                    )}
                  >
                    {mod.status === "available"
                      ? "READY"
                      : MODULE_STATUS_LABELS[mod.status].toUpperCase()}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Account & Preferences */}
        <div>
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Preferences
          </p>
          <Link
            href="/dashboard/settings"
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              pathname === "/dashboard/settings"
                ? "bg-electric-500 text-white shadow-sm"
                : "text-slate-300 hover:bg-white/8 hover:text-white"
            )}
          >
            <Settings className="h-4 w-4 shrink-0" />
            <span>Profile & Settings</span>
          </Link>
        </div>
      </div>

      {/* Phase 2 Status Card */}
      <div className="border-t border-white/10 p-4">
        <div className="rounded-xl border border-white/10 bg-navy-800/80 p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-white">
            <Sparkles className="h-3.5 w-3.5 text-electric-400" />
            Release Transparency
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
            Badges show module readiness accurately: <strong>Available</strong>{" "}
            for core tracks and <strong>Beta</strong> for expanding AI tools.
          </p>
          <Link
            href="/"
            onClick={onNavigate}
            className="mt-2.5 inline-block text-[11px] font-semibold text-electric-400 hover:text-blue-300"
          >
            View public landing page →
          </Link>
        </div>
      </div>
    </div>
  );
}
