import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Terms of Service, acceptable use guidelines, and AI educational preparation disclaimers for EngineerReady AI.",
};

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 bg-slate-50/70 py-14 sm:py-20">
        <article className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 shadow-xs space-y-8">
            <div className="space-y-3 border-b border-slate-100 pb-6">
              <Badge variant="electric" className="font-mono">
                Terms &amp; Disclaimers
              </Badge>
              <h1 className="text-3xl font-extrabold tracking-tight text-navy-900">
                Terms of Service
              </h1>
              <p className="text-xs font-mono text-slate-500">
                Effective Date: December 2026 • EngineerReady AI
              </p>
            </div>

            <section className="space-y-2.5 text-sm leading-relaxed text-slate-600">
              <h2 className="text-lg font-bold text-navy-900">
                1. Educational Preparation Purpose
              </h2>
              <p>
                EngineerReady AI provides AI-assisted communication feedback,
                simulated interviews, resume ATS reviews, timed engineering tests,
                roadmaps, analytics, and career guidance strictly for educational
                and interview-preparation purposes. Scores, readiness ratings, and
                mentorship advice do not guarantee job interviews, internships, or
                employment offers.
              </p>
            </section>

            <section className="space-y-2.5 text-sm leading-relaxed text-slate-600">
              <h2 className="text-lg font-bold text-navy-900">
                2. Accuracy &amp; User Responsibility
              </h2>
              <p>
                Students remain solely responsible for verifying technical facts,
                engineering formulas, resume accuracy (never misrepresenting skills
                or credentials), and third-party company job descriptions before
                submitting external job or campus applications.
              </p>
            </section>

            <section className="space-y-2.5 text-sm leading-relaxed text-slate-600">
              <h2 className="text-lg font-bold text-navy-900">
                3. Acceptable Use &amp; Account Integrity
              </h2>
              <p>
                Do not upload malicious executables, automated scraping traffic, or
                content violating third-party intellectual property rights. Accounts
                may be suspended if abusive automated load threatens service
                reliability for other students.
              </p>
            </section>

            <section className="space-y-2.5 text-sm leading-relaxed text-slate-600">
              <h2 className="text-lg font-bold text-navy-900">
                4. External Job Portals &amp; Beta Features
              </h2>
              <p>
                Placement discovery links route to official external company
                careers sites and public job boards whose listings are controlled
                by their respective organizations. Features labeled{" "}
                <strong>Beta</strong> may evolve as scoring rubrics and integrations
                improve. Questions can be sent via{" "}
                <Link
                  href="/contact"
                  className="font-semibold text-electric-500 hover:underline"
                >
                  Contact &amp; Feedback
                </Link>
                .
              </p>
            </section>
          </div>
        </article>
      </main>
      <Footer />
    </div>
  );
}
