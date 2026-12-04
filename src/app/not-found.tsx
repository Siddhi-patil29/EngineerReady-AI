import Link from "next/link";
import { ArrowLeft, Compass, LayoutDashboard } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col justify-between bg-slate-50/70 px-4 py-8 sm:px-8">
      <div className="mx-auto w-full max-w-5xl">
        <BrandLogo />
      </div>

      <main className="mx-auto max-w-md text-center space-y-5 py-12">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-electric-400 shadow-sm">
          <Compass className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-electric-500">
            404 • Route Not Found
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-navy-900">
            This page does not exist
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            The route you requested could not be found in EngineerReady AI.
            Return to the landing page or open your student dashboard.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Button variant="electric" asChild>
            <Link href="/dashboard">
              <LayoutDashboard className="h-4 w-4" />
              Go to Dashboard
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
          </Button>
        </div>
      </main>

      <footer className="text-center text-xs text-slate-500">
        EngineerReady AI • Phase 1 Foundation
      </footer>
    </div>
  );
}
