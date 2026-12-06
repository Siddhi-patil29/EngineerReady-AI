import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getDashboardUser } from "@/lib/supabase/user";
import { isGeminiConfigured } from "@/lib/gemini/client";
import {
  CommunicationCoachClient,
  type CommunicationSessionRecord,
} from "@/components/communication/communication-coach-client";
import type { SavedResumeSummary } from "@/lib/resume/format-context";

export const metadata: Metadata = {
  title: "AI Communication Coach",
  description:
    "Practice engineering project pitches, STAR behavioral answers, and technical explanations with AI rubric feedback.",
};

export default async function CommunicationCoachPage() {
  const user = await getDashboardUser();
  const geminiConfigured = isGeminiConfigured();

  let initialSessions: CommunicationSessionRecord[] = [];
  let savedResumes: SavedResumeSummary[] = [];
  if (user.isAuthenticated && user.userId) {
    const supabase = await createClient();
    if (supabase) {
      const [sessRes, resumeRes] = await Promise.all([
        supabase
          .from("communication_sessions")
          .select("*")
          .eq("user_id", user.userId)
          .order("created_at", { ascending: false })
          .limit(20),
        supabase
          .from("resumes")
          .select(
            "id, title, engineering_branch, target_role, summary, skills, projects, experience"
          )
          .eq("user_id", user.userId)
          .order("updated_at", { ascending: false })
          .limit(10),
      ]);

      if (Array.isArray(sessRes.data)) {
        initialSessions = sessRes.data as CommunicationSessionRecord[];
      }
      if (Array.isArray(resumeRes.data)) {
        savedResumes = resumeRes.data as SavedResumeSummary[];
      }
    }
  }

  return (
    <CommunicationCoachClient
      user={user}
      geminiConfigured={geminiConfigured}
      initialSessions={initialSessions}
      savedResumes={savedResumes}
    />
  );
}
