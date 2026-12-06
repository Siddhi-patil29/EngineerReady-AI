import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getDashboardUser } from "@/lib/supabase/user";
import { isGeminiConfigured } from "@/lib/gemini/client";
import {
  MockInterviewClient,
  type MockInterviewRecord,
} from "@/components/interview/mock-interview-client";

export const metadata: Metadata = {
  title: "AI Mock Interview",
  description:
    "Interactive branch-specific technical, core engineering, and behavioral mock interviews.",
};

export default async function MockInterviewPage() {
  const user = await getDashboardUser();
  const geminiConfigured = isGeminiConfigured();

  let initialInterviews: MockInterviewRecord[] = [];
  if (user.isAuthenticated && user.userId) {
    const supabase = await createClient();
    if (supabase) {
      const { data } = await supabase
        .from("mock_interviews")
        .select("*")
        .eq("user_id", user.userId)
        .order("created_at", { ascending: false })
        .limit(20);

      if (Array.isArray(data)) {
        initialInterviews = data as MockInterviewRecord[];
      }
    }
  }

  return (
    <MockInterviewClient
      user={user}
      geminiConfigured={geminiConfigured}
      initialInterviews={initialInterviews}
    />
  );
}
