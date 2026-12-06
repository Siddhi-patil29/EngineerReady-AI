import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchStudentAnalytics } from "@/lib/analytics/fetch-telemetry";
import type {
  MentorMessage,
  MentorTopicMode,
} from "@/lib/gemini/career-mentor";
import {
  formatResumeContextForAI,
  type SavedResumeSummary,
} from "@/lib/resume/format-context";

export interface CareerMentorThreadRecord {
  id: string;
  user_id: string;
  title: string;
  engineering_branch: string;
  topic_mode: MentorTopicMode;
  target_role: string;
  context_summary: string;
  messages: MentorMessage[];
  pinned_takeaways: string[];
  model_used: string;
  created_at: string;
  updated_at: string;
}

export interface CareerMentorContextOverview {
  readinessIndex: number;
  readinessTier: string;
  evidenceCount: number;
  latestResumeTitle: string | null;
  latestAtsScore: number | null;
  activeRoadmapTitle: string | null;
  roadmapCompletion: number | null;
  trackedApplicationsCount: number;
  summaryText: string;
}

/**
 * Loads the student's saved Career Mentor threads alongside a live cross-module
 * context summary (Analytics Readiness Index, Resume ATS/Skills, Roadmap & Placement).
 */
export async function fetchCareerMentorState(
  supabase: SupabaseClient,
  userId: string,
  branchId: string,
  targetRole?: string | null
): Promise<{
  threads: CareerMentorThreadRecord[];
  contextOverview: CareerMentorContextOverview;
}> {
  const [threadsRes, analyticsPayload, resumesRes, roadmapsRes] =
    await Promise.all([
      supabase
        .from("career_mentor_threads")
        .select("*")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false })
        .limit(25),
      fetchStudentAnalytics(supabase, userId, branchId, targetRole),
      supabase
        .from("resumes")
        .select(
          "id, title, engineering_branch, target_role, summary, skills, projects, experience, ats_score"
        )
        .eq("user_id", userId)
        .order("updated_at", { ascending: false })
        .limit(3),
      supabase
        .from("career_roadmaps")
        .select("id, title, completion_percentage, target_role")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false })
        .limit(3),
    ]);

  const { telemetry } = analyticsPayload;
  const resumes = Array.isArray(resumesRes.data)
    ? (resumesRes.data as Array<SavedResumeSummary & { ats_score?: number | null }>)
    : [];
  const latestResume = resumes[0] ?? null;

  const roadmaps = Array.isArray(roadmapsRes.data) ? roadmapsRes.data : [];
  const latestRoadmap = roadmaps[0] ?? null;

  const pillarLines = telemetry.pillars
    .map((p) => `${p.shortLabel}: ${p.score}% (target ${p.benchmarkTarget}%)`)
    .join(" | ");

  const weakTopics =
    telemetry.testDiagnostics.weakTopics.length > 0
      ? telemetry.testDiagnostics.weakTopics
          .map((t) => `${t.topic} (${t.accuracy}%)`)
          .join(", ")
      : "None flagged yet";

  const contextParts: string[] = [
    `Readiness Index: ${telemetry.readinessIndex}/100 (${telemetry.readinessTier}) across ${telemetry.totalEvidenceCount} recorded items.`,
    `Pillars: ${pillarLines}.`,
    `Weak Mock Test Topics: ${weakTopics}.`,
    `Placement Pipeline: ${telemetry.counts.applicationsTotal} tracked drive(s), ${telemetry.counts.offersCount} offer(s).`,
  ];

  if (latestRoadmap) {
    contextParts.push(
      `Active Career Roadmap: "${latestRoadmap.title}" (${latestRoadmap.completion_percentage}% complete, target: ${latestRoadmap.target_role}).`
    );
  }

  if (latestResume) {
    contextParts.push(
      `Latest Saved CV: "${latestResume.title}" (ATS: ${
        typeof latestResume.ats_score === "number"
          ? `${latestResume.ats_score}/100`
          : "Unscored"
      }).\n${formatResumeContextForAI(latestResume)}`
    );
  }

  return {
    threads: Array.isArray(threadsRes.data)
      ? (threadsRes.data as CareerMentorThreadRecord[])
      : [],
    contextOverview: {
      readinessIndex: telemetry.readinessIndex,
      readinessTier: telemetry.readinessTier,
      evidenceCount: telemetry.totalEvidenceCount,
      latestResumeTitle: latestResume?.title ?? null,
      latestAtsScore:
        typeof latestResume?.ats_score === "number"
          ? latestResume.ats_score
          : null,
      activeRoadmapTitle: latestRoadmap?.title ?? null,
      roadmapCompletion:
        typeof latestRoadmap?.completion_percentage === "number"
          ? latestRoadmap.completion_percentage
          : null,
      trackedApplicationsCount: telemetry.counts.applicationsTotal,
      summaryText: contextParts.join("\n"),
    },
  };
}
