import Link from "next/link";
import { ArrowRight, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CtaSection() {
  return (
    <section className="relative overflow-hidden bg-navy-900 bg-navy-grid py-20 sm:py-24 text-white">
      <div
        className="pointer-events-none absolute -top-24 right-1/4 h-72 w-72 rounded-full bg-electric-500/20 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-electric-400">
          Start Building Momentum
        </p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Prepare with engineering precision before placement season arrives.
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
          Create your student profile, select your engineering discipline, and
          explore the EngineerReady AI workspace built for structured career
          growth.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button variant="electric" size="lg" asChild>
            <Link href="/signup">
              Create Student Account
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white hover:border-white/30"
            asChild
          >
            <Link href="/dashboard">
              <LayoutDashboard className="h-4 w-4" />
              Explore Student Dashboard
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
