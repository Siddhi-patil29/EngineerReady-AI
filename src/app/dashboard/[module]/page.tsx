import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, Lock } from "lucide-react";
import { getModuleBySlug, PLATFORM_MODULES } from "@/data/modules";
import { ModuleIcon } from "@/components/shared/module-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function generateStaticParams() {
  return PLATFORM_MODULES.filter(
    (mod) => mod.status === "planned"
  ).map((mod) => ({ module: mod.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const { module: slug } = await params;
  const mod = getModuleBySlug(slug);
  return {
    title: mod ? mod.title : "Module Not Found",
  };
}

export default async function ModuleDetailPage({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const { module: slug } = await params;
  const mod = getModuleBySlug(slug);

  if (!mod) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-navy-900 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard Overview
        </Link>
        <Badge variant="electric" className="font-mono">
          Scheduled for {mod.phaseLabel}
        </Badge>
      </div>

      {/* Module Header Card */}
      <Card>
        <CardHeader className="sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-white shadow-xs">
              <ModuleIcon name={mod.iconName} className="h-6 w-6 text-electric-400" />
            </div>
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-electric-500">
                Module 0{mod.id} • {mod.category}
              </p>
              <CardTitle className="mt-1 text-2xl">{mod.title}</CardTitle>
              <CardDescription className="mt-1.5 max-w-2xl">
                {mod.description}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Honest Phase Status + Planned Scope */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-lg">Planned Module Capabilities</CardTitle>
            <CardDescription>
              Features scoped for {mod.phaseLabel} implementation with
              server-side Gemini API workflows and Supabase persistence.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {mod.highlights.map((item) => (
              <div
                key={item}
                className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5"
              >
                <CheckCircle2 className="h-4 w-4 text-electric-500 shrink-0 mt-0.5" />
                <span className="text-sm text-navy-900 font-medium">{item}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-lg">Current Build Status</CardTitle>
            <CardDescription>
              Module-by-module rollout architecture
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center space-y-3">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white border border-slate-200 text-navy-900">
                <Clock className="h-5 w-5 text-electric-500" />
              </div>
              <h3 className="text-sm font-bold text-navy-900">
                In Development Queue ({mod.phaseLabel})
              </h3>
              <p className="text-xs leading-relaxed text-slate-600">
                Phase 1 establishes the landing experience, authentication
                foundation, and dashboard navigation. Interactive AI workflows
                for this module are intentionally reserved for {mod.phaseLabel}.
              </p>
              <div className="pt-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <Lock className="h-3.5 w-3.5" />
                Zero simulated AI output
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <Button variant="outline" size="sm" asChild>
                <Link href="/dashboard">Return to Overview</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
