import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getDashboardUser } from "@/lib/supabase/user";
import { isGeminiConfigured } from "@/lib/gemini/client";
import {
  MockInterviewClient,
  type MockInterviewRecord,
} from "@/components/interview/mock-interview-client";
import type { SavedResumeSummary } from "@/lib/resume/format-context";

export const metadata: Metadata = {
  title: "AI Mock Interview",
  description:
    "Interactive branch-specific technical, core engineering, and behavioral mock interviews.",
};

export default async function MockInterviewPage() {
  const user = await getDashboardUser();
  const geminiConfigured = isGeminiConfigured();

  let initialInterviews: MockInterviewRecord[] = [];
  let savedResumes: SavedResumeSummary[] = [];
  if (user.isAuthenticated && user.userId) {
    const supabase = await createClient();
    if (supabase) {
      const [intRes, resumeRes] = await Promise.all([
        supabase
          .from("mock_interviews")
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

      if (Array.isArray(intRes.data)) {
        initialInterviews = intRes.data as MockInterviewRecord[];
      }
      if (Array.isArray(resumeRes.data)) {
        savedResumes = resumeRes.data as SavedResumeSummary[];
      }
    }
  }

  return (
    <MockInterviewClient
      user={user}
      geminiConfigured={geminiConfigured}
      initialInterviews={initialInterviews}
      savedResumes={savedResumes}
    />
  );
}
