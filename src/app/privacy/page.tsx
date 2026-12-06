import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How EngineerReady AI handles student accounts, microphone audio, AI processing, Supabase storage, and self-service data deletion.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 bg-slate-50/70 py-14 sm:py-20">
        <article className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 shadow-xs space-y-8">
            <div className="space-y-3 border-b border-slate-100 pb-6">
              <Badge variant="electric" className="font-mono">
                Legal &amp; Data Protection
              </Badge>
              <h1 className="text-3xl font-extrabold tracking-tight text-navy-900">
                Privacy Policy
              </h1>
              <p className="text-xs font-mono text-slate-500">
                Effective Date: December 2026 • Applies to EngineerReady AI
              </p>
            </div>

            <section className="space-y-2.5 text-sm leading-relaxed text-slate-600">
              <h2 className="text-lg font-bold text-navy-900">
                1. Information We Collect
              </h2>
              <p>
                When you create an EngineerReady AI account, we collect only the
                details needed to personalize your preparation workspace: your
                full name, email address, engineering branch, academic year and
                semester, graduation year, daily goal target, and optional career
                goal. We also store practice items you explicitly submit (such as
                communication drills, mock interview transcripts, resume drafts,
                mock test attempts, career roadmaps, and placement tracker entries).
              </p>
            </section>

            <section className="space-y-2.5 text-sm leading-relaxed text-slate-600">
              <h2 className="text-lg font-bold text-navy-900">
                2. Microphone Audio &amp; AI Processing Consent
              </h2>
              <p>
                Voice recording and audio upload in the Communication Coach and
                Mock Interview modules are strictly opt-in. Audio is recorded or
                uploaded only after your explicit browser permission and UI consent
                confirmation. Audio blobs are forwarded server-side for
                transcription and are not permanently stored as raw audio files in
                our database.
              </p>
            </section>

            <section className="space-y-2.5 text-sm leading-relaxed text-slate-600">
              <h2 className="text-lg font-bold text-navy-900">
                3. Data Security &amp; Isolation
              </h2>
              <p>
                Account authentication and PostgreSQL persistence run on Supabase
                with Row-Level Security (RLS) enabled on student data tables,
                ensuring only your authenticated user session can view, edit, or
                delete your records. AI requests are executed through Next.js
                server routes so provider keys never reach the browser. We do not
                sell or rent student profiles or resumes to third-party advertisers.
              </p>
            </section>

            <section className="space-y-2.5 text-sm leading-relaxed text-slate-600">
              <h2 className="text-lg font-bold text-navy-900">
                4. Your Rights &amp; Data Deletion
              </h2>
              <p>
                You can delete individual resumes, sessions, roadmaps, playbooks,
                or snapshots inside each module at any time, or erase all stored
                practice data and reset your profile directly from{" "}
                <Link
                  href="/dashboard/settings"
                  className="font-semibold text-electric-500 hover:underline"
                >
                  Profile &amp; Settings → Data Management
                </Link>
                . If you require additional assistance, reach us via the{" "}
                <Link
                  href="/contact"
                  className="font-semibold text-electric-500 hover:underline"
                >
                  Contact &amp; Feedback
                </Link>{" "}
                page.
              </p>
            </section>
          </div>
        </article>
      </main>
      <Footer />
    </div>
  );
}
