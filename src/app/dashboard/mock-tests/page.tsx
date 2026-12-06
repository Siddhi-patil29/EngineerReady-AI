import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getDashboardUser } from "@/lib/supabase/user";
import { isGeminiConfigured } from "@/lib/gemini/client";
import { sanitizeAttemptRecord } from "@/lib/gemini/mock-tests";
import {
  MockTestsClient,
  type MockTestAttemptRecord,
} from "@/components/mock-tests/mock-tests-client";

export const metadata: Metadata = {
  title: "Engineering Mock Tests",
  description:
    "Timed engineering mock tests covering branch core subjects, quantitative aptitude, and placement diagnostics.",
};

export default async function MockTestsPage() {
  const user = await getDashboardUser();
  const geminiConfigured = isGeminiConfigured();

  let initialAttempts: MockTestAttemptRecord[] = [];
  if (user.isAuthenticated && user.userId) {
    const supabase = await createClient();
    if (supabase) {
      const { data } = await supabase
        .from("mock_test_attempts")
        .select("*")
        .eq("user_id", user.userId)
        .order("created_at", { ascending: false })
        .limit(20);

      if (Array.isArray(data)) {
        initialAttempts = data.map((row) =>
          sanitizeAttemptRecord(row as MockTestAttemptRecord)
        );
      }
    }
  }

  return (
    <MockTestsClient
      user={user}
      geminiConfigured={geminiConfigured}
      initialAttempts={initialAttempts}
    />
  );
}
