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
  let recentSessions: DashboardActivityItem[] = [];

  if (user.isAuthenticated && user.userId) {
    const supabase = await createClient();
    if (supabase) {
      const { data } = await supabase
        .from("communication_sessions")
        .select("id, prompt_title, prompt_category, overall_score, created_at")
        .eq("user_id", user.userId)
        .order("created_at", { ascending: false })
        .limit(20);

      if (Array.isArray(data)) {
        recentSessions = data as DashboardActivityItem[];
      }
    }
  }

  return <OverviewContent user={user} recentSessions={recentSessions} />;
}
