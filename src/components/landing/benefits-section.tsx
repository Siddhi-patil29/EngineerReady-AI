import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Compass,
  FileCheck2,
  Layers,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const BENEFITS = [
  {
    icon: Compass,
    title: "Built Around Every Engineering Discipline",
    description:
      "Never get boxed into generic software prep. Rubrics, mock test banks, and target role guides adapt across CSE, IT, AI & DS, ENTC, Electrical, Instrumentation, Automation & Robotics, Mechanical, Civil, and Chemical.",
    highlight: "10+ branches + custom specialization",
  },
  {
    icon: FileCheck2,
    title: "Quantified Resume & Interview Proof",
    description:
      "Turn lab projects, CAD assemblies, PCB prototypes, and software repos into ATS-verified bullet points and structured STAR / system defense stories.",
    highlight: "Side-by-side ATS & rubric scoring",
  },
  {
    icon: Clock,
    title: "Daily Practice Built for Busy Semesters",
    description:
      "Stay consistent during exams and project submissions with 15-to-60 minute daily goals, timed mock exams, and semester-by-semester checklists.",
    highlight: "Fits coursework + placement prep",
  },
  {
    icon: Award,
    title: "Evidence-Driven Placement Confidence",
    description:
      "Replace guesswork with clear accuracy metrics across topics, recorded mock interview scorecards, and company-specific preparation playbooks.",
    highlight: "Real telemetry, zero fake scores",
  },
];

const OUTCOME_STRIP = [
  "Branch-tailored technical questions & core subject tests",
  "Private Supabase persistence with Row-Level Security",
  "Exportable ATS resumes & downloadable progress briefs",
  "Direct guidance from college semesters to final job offers",
];

export function BenefitsSection() {
  return (
    <section
      id="benefits"
      className="bg-white py-20 sm:py-24 border-b border-slate-200"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5 space-y-5">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-electric-500">
              Student Outcomes
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
              Why engineering students rely on one unified workspace
            </h2>
            <p className="text-base leading-relaxed text-slate-600">
              Campus placement cells test aptitude, domain engineering depth,
              ATS resume fit, and clear technical communication together.
              EngineerReady AI brings all four together without noisy fluff.
            </p>

            <ul className="space-y-2.5 pt-2">
              {OUTCOME_STRIP.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 text-sm text-slate-700"
                >
                  <CheckCircle2 className="h-4 w-4 text-electric-500 shrink-0 mt-0.5" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button variant="electric" asChild>
                <Link href="/signup">
                  Create Free Student Profile
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/dashboard">Preview Workspace</Link>
              </Button>
            </div>
          </div>

          <div className="lg:col-span-7 grid gap-4 sm:grid-cols-2">
            {BENEFITS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:bg-white hover:shadow-sm dark:hover:bg-navy-800 dark:hover:border-electric-500/40"
                >
                  <div>
                    <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-electric-50 text-electric-500 border border-blue-100">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-bold text-navy-900">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/70 flex items-center gap-1.5 text-[11px] font-mono font-semibold text-electric-500">
                    <Layers className="h-3.5 w-3.5" />
                    <span>{item.highlight}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl border border-blue-200/80 bg-electric-50/60 px-6 py-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-electric-500 shrink-0" />
            <p className="text-xs sm:text-sm text-navy-900 font-medium">
              <strong>Security &amp; Privacy First:</strong> Your resumes, mock
              interview transcripts, and test attempts are protected per student
              with Supabase Row-Level Security.
            </p>
          </div>
          <Link
            href="/signup"
            className="text-xs font-semibold text-electric-500 hover:underline whitespace-nowrap"
          >
            Configure your track →
          </Link>
        </div>
      </div>
    </section>
  );
}
