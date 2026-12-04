import type { Metadata } from "next";
import { OverviewContent } from "@/components/dashboard/overview-content";
import { getDashboardUser } from "@/lib/supabase/user";

export const metadata: Metadata = {
  title: "Student Dashboard",
  description:
    "EngineerReady AI student career readiness overview across modules and engineering branches.",
};

export default async function DashboardPage() {
  const user = await getDashboardUser();
  return <OverviewContent user={user} />;
}
