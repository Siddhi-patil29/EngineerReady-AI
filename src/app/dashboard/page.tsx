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
      const [commRes, intRes] = await Promise.all([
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

      recentSessions.sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }
  }

  return <OverviewContent user={user} recentSessions={recentSessions} />;
}
