import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getDashboardUser } from "@/lib/supabase/user";
import { isGeminiConfigured } from "@/lib/gemini/client";
import {
  CommunicationCoachClient,
  type CommunicationSessionRecord,
} from "@/components/communication/communication-coach-client";

export const metadata: Metadata = {
  title: "AI Communication Coach",
  description:
    "Practice engineering project pitches, STAR behavioral answers, and technical explanations with AI rubric feedback.",
};

export default async function CommunicationCoachPage() {
  const user = await getDashboardUser();
  const geminiConfigured = isGeminiConfigured();

  let initialSessions: CommunicationSessionRecord[] = [];
  if (user.isAuthenticated && user.userId) {
    const supabase = await createClient();
    if (supabase) {
      const { data } = await supabase
        .from("communication_sessions")
        .select("*")
        .eq("user_id", user.userId)
        .order("created_at", { ascending: false })
        .limit(20);

      if (Array.isArray(data)) {
        initialSessions = data as CommunicationSessionRecord[];
      }
    }
  }

  return (
    <CommunicationCoachClient
      user={user}
      geminiConfigured={geminiConfigured}
      initialSessions={initialSessions}
    />
  );
}
