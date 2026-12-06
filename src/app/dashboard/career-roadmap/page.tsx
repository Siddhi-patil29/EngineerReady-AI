import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getDashboardUser } from "@/lib/supabase/user";
import { isGeminiConfigured } from "@/lib/gemini/client";
import type { SavedResumeSummary } from "@/lib/resume/format-context";
import {
  CareerRoadmapClient,
  type CareerRoadmapRecord,
} from "@/components/roadmap/career-roadmap-client";

export const metadata: Metadata = {
  title: "Career Roadmap",
  description:
    "Semester-by-semester engineering milestones, skill-gap checklists, and portfolio project plans.",
};

export default async function CareerRoadmapPage() {
  const user = await getDashboardUser();
  const geminiConfigured = isGeminiConfigured();

  let initialRoadmaps: CareerRoadmapRecord[] = [];
  let savedResumes: SavedResumeSummary[] = [];

  if (user.isAuthenticated && user.userId) {
    const supabase = await createClient();
    if (supabase) {
      const [roadmapRes, resumeRes] = await Promise.all([
        supabase
          .from("career_roadmaps")
          .select("*")
          .eq("user_id", user.userId)
          .order("updated_at", { ascending: false })
          .limit(15),
        supabase
          .from("resumes")
          .select(
            "id, title, engineering_branch, target_role, summary, skills, projects, experience"
          )
          .eq("user_id", user.userId)
          .order("updated_at", { ascending: false })
          .limit(10),
      ]);

      if (Array.isArray(roadmapRes.data)) {
        initialRoadmaps = roadmapRes.data as CareerRoadmapRecord[];
      }
      if (Array.isArray(resumeRes.data)) {
        savedResumes = resumeRes.data as SavedResumeSummary[];
      }
    }
  }

  return (
    <CareerRoadmapClient
      user={user}
      geminiConfigured={geminiConfigured}
      initialRoadmaps={initialRoadmaps}
      savedResumes={savedResumes}
    />
  );
}
