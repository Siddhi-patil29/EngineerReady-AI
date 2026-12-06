import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, HelpCircle } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Help & FAQ",
  description:
    "Frequently asked questions about EngineerReady AI branches, microphone permissions, mock tests, resume ATS checks, and data deletion.",
};

const FAQS = [
  {
    category: "Profiles & Branches",
    question: "My exact engineering specialization isn't in the quick list. Can I still use EngineerReady AI?",
    answer:
      "Yes. Choose 'Other (Enter Custom Branch...)' inside any Branch selector (Profile Settings, Mock Tests, Resume Builder, Mock Interview, or Dashboard) and type your exact stream (e.g., Mechatronics, Aeronautical, Biotechnology, Mining). Prompts, test topics, and playbooks adapt dynamically.",
  },
  {
    category: "Communication & Audio",
    question: "How does microphone recording & audio upload work? Do you save my voice?",
    answer:
      "Before recording or uploading audio in Communication Coach, you confirm microphone/audio consent. Audio is transmitted strictly to our server API for transcription, and only the resulting text transcript and evaluation scores are stored in your private Supabase history.",
  },
  {
    category: "AI Scores & Credibility",
    question: "What do 'Available' and 'Beta' labels mean on platform modules?",
    answer:
      "Available modules have completed core workflows and end-to-end validation. Beta modules are active features receiving iterative improvements (such as expanded speech analytics, live external job search feeds, and cross-module diagnostics).",
  },
  {
    category: "Resume Builder",
    question: "Can I import my old PDF or Word resume and export a new PDF?",
    answer:
      "Yes. Use the 'Old Resume ATS Checker & Importer' in Resume & CV Builder to upload a .pdf, .docx, or .txt resume, audit it against a target job description, edit sections cleanly, and download a PDF or print-ready sheet.",
  },
  {
    category: "Privacy & Deletion",
    question: "How do I delete my practice sessions, resumes, or personal data?",
    answer:
      "You can delete individual records directly inside each module, or visit Profile & Settings → Data Management & Deletion to clear all stored practice datasets and reset your profile in one step.",
  },
];

export default function HelpFaqPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 bg-slate-50/70 py-14 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs space-y-3">
            <Badge variant="electric" className="font-mono">
              Student Support
            </Badge>
            <h1 className="text-3xl font-extrabold tracking-tight text-navy-900">
              Help &amp; Frequently Asked Questions
            </h1>
            <p className="text-sm text-slate-600 max-w-2xl">
              Quick answers on branch customization, microphone permissions, mock
              assessments, ATS resume exports, and data privacy controls.
            </p>
          </div>

          <div className="space-y-4">
            {FAQS.map((item) => (
              <div
                key={item.question}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-2"
              >
                <div className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-electric-500 shrink-0" />
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-electric-500">
                    {item.category}
                  </span>
                </div>
                <h2 className="text-base font-bold text-navy-900">
                  {item.question}
                </h2>
                <p className="text-sm leading-relaxed text-slate-600">
                  {item.answer}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-electric-50/60 p-6">
            <div>
              <h3 className="text-sm font-bold text-navy-900">
                Still have a question or found a bug?
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Send your feedback or engineering branch request directly to the
                platform team.
              </p>
            </div>
            <Button variant="electric" size="sm" asChild>
              <Link href="/contact">
                Open Contact &amp; Feedback
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
