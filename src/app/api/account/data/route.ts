import { NextResponse } from "next/server";
import { createClient as createSupabaseAdmin } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

const USER_ACTIVITY_TABLES = [
  "communication_sessions",
  "mock_interviews",
  "resumes",
  "mock_test_attempts",
  "career_roadmaps",
  "placement_applications",
  "placement_playbooks",
  "analytics_snapshots",
  "career_mentor_threads",
] as const;

export async function GET() {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    tablesCovered: USER_ACTIVITY_TABLES,
  });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const confirmation =
    typeof body.confirmation === "string" ? body.confirmation.trim() : "";
  if (confirmation !== "DELETE") {
    return NextResponse.json(
      { error: 'Please type "DELETE" to confirm data removal.' },
      { status: 400 }
    );
  }

  const scope =
    body.scope === "reset_and_signout" ? "reset_and_signout" : "practice_data";

  const deleteResults = await Promise.all(
    USER_ACTIVITY_TABLES.map((table) =>
      supabase.from(table).delete().eq("user_id", user.id)
    )
  );

  const failedTables: string[] = [];
  deleteResults.forEach((res, idx) => {
    if (res.error) {
      failedTables.push(USER_ACTIVITY_TABLES[idx]);
    }
  });

  if (failedTables.length > 0) {
    return NextResponse.json(
      {
        error: `Failed to delete records from: ${failedTables.join(", ")}.`,
      },
      { status: 500 }
    );
  }

  if (scope === "reset_and_signout") {
    await Promise.all([
      supabase
        .from("student_profiles")
        .update({
          full_name: "Deleted Student",
          engineering_branch: "cse",
          target_role: null,
        })
        .eq("id", user.id),
      supabase.auth.updateUser({
        data: {
          full_name: null,
          engineering_branch: null,
          graduation_year: null,
          academic_year: null,
          current_semester: null,
          daily_goal_minutes: null,
        },
      }),
    ]);

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    let accountDeleted = false;

    if (supabaseUrl && serviceRoleKey) {
      try {
        const adminClient = createSupabaseAdmin(supabaseUrl, serviceRoleKey, {
          auth: { autoRefreshToken: false, persistSession: false },
        });
        const { error: adminErr } = await adminClient.auth.admin.deleteUser(
          user.id
        );
        accountDeleted = !adminErr;
      } catch {
        accountDeleted = false;
      }
    }

    await supabase.auth.signOut();

    return NextResponse.json({
      deleted: true,
      scope,
      accountDeleted,
      message: accountDeleted
        ? "Your account and all associated practice data have been permanently deleted."
        : "All practice history has been deleted and your profile details have been scrubbed and signed out.",
    });
  }

  return NextResponse.json({
    deleted: true,
    scope,
    tablesCleared: USER_ACTIVITY_TABLES.length,
    message:
      "All practice sessions, resumes, mock test attempts, roadmaps, placement trackers, analytics snapshots, and mentor threads have been permanently deleted.",
  });
}
