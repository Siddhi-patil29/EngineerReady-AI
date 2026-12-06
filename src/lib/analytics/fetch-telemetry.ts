import type { SupabaseClient } from "@supabase/supabase-js";
import {
  computeAnalyticsTelemetry,
  type AnalyticsRawData,
  type AnalyticsTelemetry,
} from "@/lib/analytics/compute";
import type {
  AnalyticsPriorityGap,
  AnalyticsWeeklyAction,
} from "@/lib/gemini/analytics";

export interface AnalyticsSnapshotRecord {
  id: string;
  user_id: string;
  engineering_branch: string;
  target_role: string;
  readiness_index: number;
  readiness_tier: string;
  pillar_scores: Record<string, number>;
  executive_summary: string;
  strengths: string[];
  priority_gaps: AnalyticsPriorityGap[];
  weekly_action_plan: AnalyticsWeeklyAction[];
  total_evidence_count: number;
  model_used: string;
  created_at: string;
}

export interface StudentAnalyticsPayload {
  telemetry: AnalyticsTelemetry;
  snapshots: AnalyticsSnapshotRecord[];
}

/**
 * Loads cross-module records for the given student and computes real-time
 * telemetry alongside saved Readiness Diagnostic Snapshots.
 */
export async function fetchStudentAnalytics(
  supabase: SupabaseClient,
  userId: string,
  branchId: string,
  targetRole?: string | null
): Promise<StudentAnalyticsPayload> {
  const [
    commRes,
    intRes,
    resumeRes,
    testRes,
    roadmapRes,
    appsRes,
    playbooksRes,
    snapshotsRes,
  ] = await Promise.all([
    supabase
      .from("communication_sessions")
      .select(
        "id, prompt_title, word_count, filler_word_count, clarity_score, structure_score, technical_precision_score, overall_score, created_at"
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("mock_interviews")
      .select(
        "id, target_role, status, technical_score, problem_solving_score, communication_score, overall_score, hire_readiness, created_at"
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("resumes")
      .select("id, title, ats_score, updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(30),
    supabase
      .from("mock_test_attempts")
      .select(
        "id, title, test_category, status, question_count, score_percentage, time_spent_seconds, topic_breakdown, created_at"
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("career_roadmaps")
      .select("id, title, completion_percentage, updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(20),
    supabase
      .from("placement_applications")
      .select("id, stage, updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(60),
    supabase
      .from("placement_playbooks")
      .select("id, completion_percentage, updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(30),
    supabase
      .from("analytics_snapshots")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  const rawData: AnalyticsRawData = {
    branchId,
    targetRole,
    communicationSessions: Array.isArray(commRes.data) ? commRes.data : [],
    mockInterviews: Array.isArray(intRes.data) ? intRes.data : [],
    resumes: Array.isArray(resumeRes.data) ? resumeRes.data : [],
    mockTestAttempts: Array.isArray(testRes.data) ? testRes.data : [],
    careerRoadmaps: Array.isArray(roadmapRes.data) ? roadmapRes.data : [],
    placementApplications: Array.isArray(appsRes.data) ? appsRes.data : [],
    placementPlaybooks: Array.isArray(playbooksRes.data)
      ? playbooksRes.data
      : [],
  };

  return {
    telemetry: computeAnalyticsTelemetry(rawData),
    snapshots: Array.isArray(snapshotsRes.data)
      ? (snapshotsRes.data as AnalyticsSnapshotRecord[])
      : [],
  };
}
