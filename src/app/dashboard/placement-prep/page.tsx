import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getDashboardUser } from "@/lib/supabase/user";
import { isGeminiConfigured } from "@/lib/gemini/client";
import type { SavedResumeSummary } from "@/lib/resume/format-context";
import {
  PlacementPrepClient,
  type PlacementApplicationRecord,
  type PlacementPlaybookRecord,
} from "@/components/placement/placement-prep-client";

export const metadata: Metadata = {
  title: "Job and Placement Preparation",
  description:
    "Company-pattern hiring playbooks, drive readiness checklists, and job application pipeline tracker.",
};

export default async function PlacementPrepPage() {
  const user = await getDashboardUser();
  const geminiConfigured = isGeminiConfigured();

  let initialApplications: PlacementApplicationRecord[] = [];
  let initialPlaybooks: PlacementPlaybookRecord[] = [];
  let savedResumes: SavedResumeSummary[] = [];

  if (user.isAuthenticated && user.userId) {
    const supabase = await createClient();
    if (supabase) {
      const [appsRes, playbooksRes, resumeRes] = await Promise.all([
        supabase
          .from("placement_applications")
          .select("*")
          .eq("user_id", user.userId)
          .order("updated_at", { ascending: false })
          .limit(40),
        supabase
          .from("placement_playbooks")
          .select("*")
          .eq("user_id", user.userId)
          .order("updated_at", { ascending: false })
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

      if (Array.isArray(appsRes.data)) {
        initialApplications = appsRes.data as PlacementApplicationRecord[];
      }
      if (Array.isArray(playbooksRes.data)) {
        initialPlaybooks = playbooksRes.data as PlacementPlaybookRecord[];
      }
      if (Array.isArray(resumeRes.data)) {
        savedResumes = resumeRes.data as SavedResumeSummary[];
      }
    }
  }

  return (
    <PlacementPrepClient
      user={user}
      geminiConfigured={geminiConfigured}
      initialApplications={initialApplications}
      initialPlaybooks={initialPlaybooks}
      savedResumes={savedResumes}
    />
  );
}
