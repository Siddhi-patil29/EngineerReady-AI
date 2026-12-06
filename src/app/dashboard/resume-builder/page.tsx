import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getDashboardUser } from "@/lib/supabase/user";
import { isGeminiConfigured } from "@/lib/gemini/client";
import {
  ResumeBuilderClient,
  type ResumeRecord,
} from "@/components/resume/resume-builder-client";

export const metadata: Metadata = {
  title: "AI Resume and CV Builder",
  description:
    "Build ATS-verified engineering resumes with Gemini keyword audits and PDF export.",
};

export default async function ResumeBuilderPage() {
  const user = await getDashboardUser();
  const geminiConfigured = isGeminiConfigured();

  let initialResumes: ResumeRecord[] = [];
  if (user.isAuthenticated && user.userId) {
    const supabase = await createClient();
    if (supabase) {
      const { data } = await supabase
        .from("resumes")
        .select("*")
        .eq("user_id", user.userId)
        .order("updated_at", { ascending: false })
        .limit(20);

      if (Array.isArray(data)) {
        initialResumes = data as ResumeRecord[];
      }
    }
  }

  return (
    <ResumeBuilderClient
      user={user}
      geminiConfigured={geminiConfigured}
      initialResumes={initialResumes}
    />
  );
}
