import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getDashboardUser } from "@/lib/supabase/user";
import { isGeminiConfigured } from "@/lib/gemini/client";
import {
  fetchCareerMentorState,
  type CareerMentorContextOverview,
  type CareerMentorThreadRecord,
} from "@/lib/mentor/context";
import { CareerMentorClient } from "@/components/mentor/career-mentor-client";

export const metadata: Metadata = {
  title: "AI Career Mentor",
  description:
    "Context-aware AI engineering career mentor for electives, capstone projects, job offers, GATE/MS vs industry decisions, and career pivots.",
};

export default async function CareerMentorPage() {
  const user = await getDashboardUser();
  const geminiConfigured = isGeminiConfigured();

  let initialThreads: CareerMentorThreadRecord[] = [];
  let initialContext: CareerMentorContextOverview = {
    readinessIndex: 0,
    readinessTier: "Foundation",
    evidenceCount: 0,
    latestResumeTitle: null,
    latestAtsScore: null,
    activeRoadmapTitle: null,
    roadmapCompletion: null,
    trackedApplicationsCount: 0,
    summaryText: "",
  };

  if (user.isAuthenticated && user.userId) {
    const supabase = await createClient();
    if (supabase) {
      const state = await fetchCareerMentorState(
        supabase,
        user.userId,
        user.branchId,
        user.targetRole
      );
      initialThreads = state.threads;
      initialContext = state.contextOverview;
    }
  }

  return (
    <CareerMentorClient
      user={user}
      geminiConfigured={geminiConfigured}
      initialThreads={initialThreads}
      initialContext={initialContext}
    />
  );
}
