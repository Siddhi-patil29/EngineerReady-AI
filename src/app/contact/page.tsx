import type { Metadata } from "next";
import Link from "next/link";
import { Github, HelpCircle, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { ContactForm } from "@/components/legal/contact-form";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Contact & Feedback",
  description:
    "Send product feedback, report issues, request engineering branches, or contact the EngineerReady AI team.",
};

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 bg-slate-50/70 py-14 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-5">
              <Badge variant="electric" className="font-mono">
                Contact &amp; Feedback
              </Badge>
              <h1 className="text-3xl font-extrabold tracking-tight text-navy-900">
                Help us improve EngineerReady AI
              </h1>
              <p className="text-sm leading-relaxed text-slate-600">
                Found a bug, want another engineering specialization added, or
                have suggestions for mock interview rubrics and ATS checks? Let
                us know directly.
              </p>

              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 text-xs">
                <div className="flex items-start gap-2.5">
                  <HelpCircle className="h-4 w-4 text-electric-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-navy-900">Quick Answers</p>
                    <p className="text-slate-600 mt-0.5">
                      Browse common questions in our{" "}
                      <Link
                        href="/help"
                        className="font-semibold text-electric-500 hover:underline"
                      >
                        Help &amp; FAQ
                      </Link>
                      .
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-electric-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-navy-900">Data Removal</p>
                    <p className="text-slate-600 mt-0.5">
                      You can delete stored sessions or reset your profile in{" "}
                      <Link
                        href="/dashboard/settings"
                        className="font-semibold text-electric-500 hover:underline"
                      >
                        Profile &amp; Settings
                      </Link>
                      .
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Github className="h-4 w-4 text-electric-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-navy-900">Source Repository</p>
                    <a
                      href="https://github.com/Siddhi-patil29/EngineerReady-AI"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-electric-500 font-semibold hover:underline"
                    >
                      Siddhi-patil29/EngineerReady-AI
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
              <h2 className="text-lg font-bold text-navy-900 mb-4">
                Send a Message
              </h2>
              <ContactForm />
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
