import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getDashboardUser } from "@/lib/supabase/user";
import { isGeminiConfigured } from "@/lib/gemini/client";
import {
  computeAnalyticsTelemetry,
  type AnalyticsTelemetry,
} from "@/lib/analytics/compute";
import {
  fetchStudentAnalytics,
  type AnalyticsSnapshotRecord,
} from "@/lib/analytics/fetch-telemetry";
import { AnalyticsClient } from "@/components/analytics/analytics-client";

export const metadata: Metadata = {
  title: "Performance Analytics",
  description:
    "Unified Composite Engineering Readiness Index, 5-pillar benchmarks, topic mastery heatmaps, score trajectory, and AI diagnostic briefs.",
};

export default async function AnalyticsPage() {
  const user = await getDashboardUser();
  const geminiConfigured = isGeminiConfigured();

  let telemetry: AnalyticsTelemetry = computeAnalyticsTelemetry({
    branchId: user.branchId,
    targetRole: user.targetRole,
    communicationSessions: [],
    mockInterviews: [],
    resumes: [],
    mockTestAttempts: [],
    careerRoadmaps: [],
    placementApplications: [],
    placementPlaybooks: [],
  });
  let snapshots: AnalyticsSnapshotRecord[] = [];

  if (user.isAuthenticated && user.userId) {
    const supabase = await createClient();
    if (supabase) {
      const payload = await fetchStudentAnalytics(
        supabase,
        user.userId,
        user.branchId,
        user.targetRole
      );
      telemetry = payload.telemetry;
      snapshots = payload.snapshots;
    }
  }

  return (
    <AnalyticsClient
      user={user}
      geminiConfigured={geminiConfigured}
      initialTelemetry={telemetry}
      initialSnapshots={snapshots}
    />
  );
}
