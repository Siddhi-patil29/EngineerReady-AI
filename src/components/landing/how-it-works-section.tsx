import { CheckCircle2 } from "lucide-react";

const STEPS = [
  {
    step: "01",
    title: "Configure Your Engineering Profile",
    description:
      "Select your engineering branch, current semester, graduation year, and target roles—from core manufacturing and VLSI to software engineering.",
    outcome: "Tailored subject weights & career benchmarks",
  },
  {
    step: "02",
    title: "Baseline Your Technical & Soft Skills",
    description:
      "Run structured mock assessments, practice technical communication, and audit your engineering resume against industry ATS patterns.",
    outcome: "Pinpointed skill gaps across fundamentals",
  },
  {
    step: "03",
    title: "Follow Your Guided Prep Sprint",
    description:
      "Execute weekly roadmap tasks, refine project impact statements, and rehearse branch-specific interview probes with actionable rubrics.",
    outcome: "Measurable improvement week over week",
  },
  {
    step: "04",
    title: "Enter Placement Drives Prepared",
    description:
      "Track readiness metrics across aptitude, core engineering concepts, and interview composure before campus or off-campus hiring begins.",
    outcome: "Confident performance across every round",
  },
];

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="bg-white py-20 sm:py-24 border-b border-slate-200">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-electric-500">
            Structured Workflow
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
            How EngineerReady AI works
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            A disciplined four-stage preparation loop designed around real
            engineering hiring pipelines.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((item) => (
            <div
              key={item.step}
              className="relative flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-6 transition-colors hover:border-slate-300 hover:bg-white"
            >
              <div>
                <div className="flex items-center justify-between mb-5">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-navy-900 dark:bg-electric-500 font-mono text-sm font-bold text-white">
                    {item.step}
                  </span>
                  <span className="h-px flex-1 ml-4 bg-slate-200 hidden lg:block" />
                </div>
                <h3 className="text-base font-bold text-navy-900">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>

              <div className="mt-6 flex items-start gap-2 rounded-lg border border-blue-100 bg-electric-50/70 px-3 py-2.5 text-xs font-medium text-navy-800 dark:border-blue-500/25 dark:text-blue-200">
                <CheckCircle2 className="h-4 w-4 text-electric-500 shrink-0 mt-0.5" />
                <span>{item.outcome}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
