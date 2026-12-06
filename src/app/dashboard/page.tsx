import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getDashboardUser } from "@/lib/supabase/user";
import {
  OverviewContent,
  type DashboardActivityItem,
} from "@/components/dashboard/overview-content";

export const metadata: Metadata = {
  title: "Student Dashboard",
  description:
    "EngineerReady AI student career readiness overview across modules and engineering branches.",
};

export default async function DashboardPage() {
  const user = await getDashboardUser();
  const recentSessions: DashboardActivityItem[] = [];

  if (user.isAuthenticated && user.userId) {
    const supabase = await createClient();
    if (supabase) {
      const [
        commRes,
        intRes,
        resumeRes,
        testRes,
        roadmapRes,
        appsRes,
        playbooksRes,
        analyticsRes,
        mentorRes,
      ] = await Promise.all([
        supabase
          .from("communication_sessions")
          .select("id, prompt_title, overall_score, created_at")
          .eq("user_id", user.userId)
          .order("created_at", { ascending: false })
          .limit(20),
        supabase
          .from("mock_interviews")
          .select("id, target_role, overall_score, status, created_at")
          .eq("user_id", user.userId)
          .order("created_at", { ascending: false })
          .limit(20),
        supabase
          .from("resumes")
          .select("id, title, ats_score, updated_at")
          .eq("user_id", user.userId)
          .order("updated_at", { ascending: false })
          .limit(20),
        supabase
          .from("mock_test_attempts")
          .select("id, title, score_percentage, status, created_at")
          .eq("user_id", user.userId)
          .order("created_at", { ascending: false })
          .limit(20),
        supabase
          .from("career_roadmaps")
          .select("id, title, completion_percentage, updated_at")
          .eq("user_id", user.userId)
          .order("updated_at", { ascending: false })
          .limit(10),
        supabase
          .from("placement_applications")
          .select("id, company_name, role_title, stage, updated_at")
          .eq("user_id", user.userId)
          .order("updated_at", { ascending: false })
          .limit(15),
        supabase
          .from("placement_playbooks")
          .select("id, company_or_track, completion_percentage, updated_at")
          .eq("user_id", user.userId)
          .order("updated_at", { ascending: false })
          .limit(10),
        supabase
          .from("analytics_snapshots")
          .select("id, target_role, readiness_index, created_at")
          .eq("user_id", user.userId)
          .order("created_at", { ascending: false })
          .limit(10),
        supabase
          .from("career_mentor_threads")
          .select("id, title, updated_at")
          .eq("user_id", user.userId)
          .order("updated_at", { ascending: false })
          .limit(10),
      ]);

      if (Array.isArray(commRes.data)) {
        for (const row of commRes.data) {
          recentSessions.push({
            id: row.id,
            kind: "communication",
            title: row.prompt_title,
            score: row.overall_score,
            status: "completed",
            created_at: row.created_at,
          });
        }
      }

      if (Array.isArray(intRes.data)) {
        for (const row of intRes.data) {
          recentSessions.push({
            id: row.id,
            kind: "interview",
            title: `Mock Interview: ${row.target_role}`,
            score: row.overall_score ?? null,
            status: row.status === "completed" ? "completed" : "in_progress",
            created_at: row.created_at,
          });
        }
      }

      if (Array.isArray(resumeRes.data)) {
        for (const row of resumeRes.data) {
          recentSessions.push({
            id: row.id,
            kind: "resume",
            title: `Resume: ${row.title}`,
            score: typeof row.ats_score === "number" ? row.ats_score : null,
            status: typeof row.ats_score === "number" ? "completed" : "in_progress",
            created_at: row.updated_at,
          });
        }
      }

      if (Array.isArray(testRes.data)) {
        for (const row of testRes.data) {
          recentSessions.push({
            id: row.id,
            kind: "test",
            title: `Mock Test: ${row.title}`,
            score:
              typeof row.score_percentage === "number"
                ? row.score_percentage
                : null,
            status: row.status === "completed" ? "completed" : "in_progress",
            created_at: row.created_at,
          });
        }
      }

      if (Array.isArray(roadmapRes.data)) {
        for (const row of roadmapRes.data) {
          recentSessions.push({
            id: row.id,
            kind: "roadmap",
            title: `Roadmap: ${row.title}`,
            score:
              typeof row.completion_percentage === "number"
                ? row.completion_percentage
                : 0,
            status:
              typeof row.completion_percentage === "number" &&
              row.completion_percentage >= 100
                ? "completed"
                : "in_progress",
            created_at: row.updated_at,
          });
        }
      }

      if (Array.isArray(playbooksRes.data)) {
        for (const row of playbooksRes.data) {
          recentSessions.push({
            id: row.id,
            kind: "placement",
            title: `Playbook: ${row.company_or_track}`,
            score:
              typeof row.completion_percentage === "number"
                ? row.completion_percentage
                : 0,
            status:
              typeof row.completion_percentage === "number" &&
              row.completion_percentage >= 100
                ? "completed"
                : "in_progress",
            created_at: row.updated_at,
          });
        }
      }

      if (Array.isArray(appsRes.data)) {
        for (const row of appsRes.data) {
          recentSessions.push({
            id: row.id,
            kind: "placement",
            title: `Application: ${row.company_name} (${row.role_title})`,
            score: null,
            status: row.stage === "offer" ? "completed" : "in_progress",
            created_at: row.updated_at,
          });
        }
      }

      if (Array.isArray(analyticsRes.data)) {
        for (const row of analyticsRes.data) {
          recentSessions.push({
            id: row.id,
            kind: "analytics",
            title: `Readiness Diagnostic: ${row.target_role}`,
            score:
              typeof row.readiness_index === "number"
                ? row.readiness_index
                : null,
            status: "completed",
            created_at: row.created_at,
          });
        }
      }

      if (Array.isArray(mentorRes.data)) {
        for (const row of mentorRes.data) {
          recentSessions.push({
            id: row.id,
            kind: "mentor",
            title: `Mentor: ${row.title}`,
            score: null,
            status: "completed",
            created_at: row.updated_at,
          });
        }
      }

      recentSessions.sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }
  }

  return <OverviewContent user={user} recentSessions={recentSessions} />;
}
