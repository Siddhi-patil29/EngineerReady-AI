import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { resolveBranch } from "@/data/branches";
import { isGeminiConfigured } from "@/lib/gemini/client";
import { generateAnalyticsBriefWithGemini } from "@/lib/gemini/analytics";
import { fetchStudentAnalytics } from "@/lib/analytics/fetch-telemetry";

export async function GET(request: Request) {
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

  const { searchParams } = new URL(request.url);
  const queryBranch = searchParams.get("branchId")?.trim();
  const queryRole = searchParams.get("targetRole")?.trim();

  const { data: profile } = await supabase
    .from("student_profiles")
    .select("engineering_branch, target_role")
    .eq("id", user.id)
    .maybeSingle();

  const effectiveBranch = resolveBranch(
    queryBranch || profile?.engineering_branch || "cse"
  );
  const effectiveRole = queryRole || profile?.target_role || null;

  try {
    const payload = await fetchStudentAnalytics(
      supabase,
      user.id,
      effectiveBranch.id,
      effectiveRole
    );
    return NextResponse.json(payload);
  } catch (err) {
    console.error("Analytics GET error:", err);
    return NextResponse.json(
      { error: "Failed to load performance analytics." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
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
    return NextResponse.json(
      { error: "Please sign in to generate Performance Analytics diagnostics." },
      { status: 401 }
    );
  }

  if (!isGeminiConfigured()) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY is not configured yet. Add your Gemini API key on the server to generate AI Diagnostic Briefs.",
      },
      { status: 503 }
    );
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }

  const { data: profile } = await supabase
    .from("student_profiles")
    .select("engineering_branch, target_role")
    .eq("id", user.id)
    .maybeSingle();

  const rawBranch =
    typeof body.branchId === "string" && body.branchId.trim()
      ? body.branchId.trim()
      : profile?.engineering_branch || "cse";
  const branch = resolveBranch(rawBranch);

  const targetRole =
    typeof body.targetRole === "string" && body.targetRole.trim()
      ? body.targetRole.trim().slice(0, 120)
      : profile?.target_role || branch.targetRoles[0] || "Graduate Engineer";

  try {
    const { telemetry } = await fetchStudentAnalytics(
      supabase,
      user.id,
      branch.id,
      targetRole
    );

    const brief = await generateAnalyticsBriefWithGemini(telemetry);

    const pillarScores: Record<string, number> = {};
    for (const pillar of telemetry.pillars) {
      pillarScores[pillar.key] = pillar.score;
    }

    const { data: inserted, error: insertError } = await supabase
      .from("analytics_snapshots")
      .insert({
        user_id: user.id,
        engineering_branch: branch.id,
        target_role: telemetry.targetRole,
        readiness_index: telemetry.readinessIndex,
        readiness_tier: telemetry.readinessTier,
        pillar_scores: pillarScores,
        executive_summary: brief.executiveSummary,
        strengths: brief.strengths,
        priority_gaps: brief.priorityGaps,
        weekly_action_plan: brief.weeklyActionPlan,
        total_evidence_count: telemetry.totalEvidenceCount,
        model_used: brief.modelUsed,
      })
      .select("*")
      .single();

    if (insertError || !inserted) {
      console.error("Analytics snapshot insert error:", insertError);
      return NextResponse.json(
        { error: "Failed to save diagnostic snapshot." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { telemetry, snapshot: inserted },
      { status: 201 }
    );
  } catch (err) {
    console.error("Analytics diagnostic generation error:", err);
    const message =
      err instanceof Error
        ? err.message
        : "Failed to generate analytics brief.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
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

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim();

  if (!id) {
    return NextResponse.json(
      { error: "Missing snapshot id." },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("analytics_snapshots")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json(
      { error: "Failed to delete diagnostic snapshot." },
      { status: 500 }
    );
  }

  return NextResponse.json({ deleted: true });
}
