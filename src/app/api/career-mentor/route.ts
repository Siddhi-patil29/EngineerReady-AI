import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { resolveBranch } from "@/data/branches";
import { isGeminiConfigured, isTransientGeminiError } from "@/lib/gemini/client";
import {
  askCareerMentorWithGemini,
  type MentorMessage,
  type MentorTopicMode,
} from "@/lib/gemini/career-mentor";
import { fetchCareerMentorState } from "@/lib/mentor/context";

const VALID_MODES = new Set<MentorTopicMode>([
  "general",
  "electives_projects",
  "internship_offer",
  "higher_studies_vs_job",
  "career_pivot",
]);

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

  const branch = resolveBranch(
    queryBranch || profile?.engineering_branch || "cse"
  );
  const effectiveRole = queryRole || profile?.target_role || null;

  try {
    const state = await fetchCareerMentorState(
      supabase,
      user.id,
      branch.id,
      effectiveRole
    );
    return NextResponse.json(state);
  } catch (err) {
    console.error("Career Mentor GET error:", err);
    return NextResponse.json(
      { error: "Failed to load AI Career Mentor state." },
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
      { error: "Please sign in to chat with your AI Career Mentor." },
      { status: 401 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const action = typeof body.action === "string" ? body.action : "ask";

  if (action === "pin_takeaway" || action === "remove_takeaway") {
    const threadId =
      typeof body.threadId === "string" ? body.threadId.trim() : "";
    const takeaway =
      typeof body.takeaway === "string" ? body.takeaway.trim().slice(0, 300) : "";

    if (!threadId || !takeaway) {
      return NextResponse.json(
        { error: "Missing threadId or takeaway text." },
        { status: 400 }
      );
    }

    const { data: existing, error: fetchError } = await supabase
      .from("career_mentor_threads")
      .select("id, pinned_takeaways")
      .eq("id", threadId)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json(
        { error: "Mentor thread not found." },
        { status: 404 }
      );
    }

    const currentPins = Array.isArray(existing.pinned_takeaways)
      ? existing.pinned_takeaways.filter((x): x is string => typeof x === "string")
      : [];

    const nextPins =
      action === "pin_takeaway"
        ? currentPins.includes(takeaway)
          ? currentPins
          : [takeaway, ...currentPins].slice(0, 12)
        : currentPins.filter((x) => x !== takeaway);

    const { data: updated, error: updateError } = await supabase
      .from("career_mentor_threads")
      .update({ pinned_takeaways: nextPins })
      .eq("id", existing.id)
      .eq("user_id", user.id)
      .select("*")
      .single();

    if (updateError || !updated) {
      return NextResponse.json(
        { error: "Failed to update pinned takeaways." },
        { status: 500 }
      );
    }

    return NextResponse.json({ thread: updated });
  }

  if (action !== "ask") {
    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  }

  if (!isGeminiConfigured()) {
    return NextResponse.json(
      {
        code: "GEMINI_NOT_CONFIGURED",
        error: "GEMINI_API_KEY is not configured on the server.",
      },
      { status: 503 }
    );
  }

  const userMessage =
    typeof body.message === "string" ? body.message.trim().slice(0, 3000) : "";
  if (userMessage.length < 4) {
    return NextResponse.json(
      { error: "Please enter a question or dilemma (at least 4 characters)." },
      { status: 400 }
    );
  }

  const threadId =
    typeof body.threadId === "string" && body.threadId.trim()
      ? body.threadId.trim()
      : null;
  const includeContext = body.includeContext !== false;

  const { data: profile } = await supabase
    .from("student_profiles")
    .select("engineering_branch, target_role")
    .eq("id", user.id)
    .maybeSingle();

  let existingThread: {
    id: string;
    title: string;
    engineering_branch: string;
    topic_mode: MentorTopicMode;
    target_role: string;
    messages: MentorMessage[];
    pinned_takeaways: string[];
  } | null = null;

  if (threadId) {
    const { data, error } = await supabase
      .from("career_mentor_threads")
      .select(
        "id, title, engineering_branch, topic_mode, target_role, messages, pinned_takeaways"
      )
      .eq("id", threadId)
      .eq("user_id", user.id)
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: "Mentor conversation not found." },
        { status: 404 }
      );
    }
    existingThread = {
      ...data,
      topic_mode: VALID_MODES.has(data.topic_mode as MentorTopicMode)
        ? (data.topic_mode as MentorTopicMode)
        : "general",
      messages: Array.isArray(data.messages)
        ? (data.messages as MentorMessage[])
        : [],
      pinned_takeaways: Array.isArray(data.pinned_takeaways)
        ? (data.pinned_takeaways as string[])
        : [],
    };
  }

  const rawBranch =
    typeof body.branchId === "string" && body.branchId.trim()
      ? body.branchId.trim()
      : existingThread?.engineering_branch || profile?.engineering_branch || "cse";
  const branch = resolveBranch(rawBranch);

  const topicMode: MentorTopicMode =
    typeof body.topicMode === "string" &&
    VALID_MODES.has(body.topicMode as MentorTopicMode)
      ? (body.topicMode as MentorTopicMode)
      : existingThread?.topic_mode || "general";

  const targetRole =
    typeof body.targetRole === "string" && body.targetRole.trim()
      ? body.targetRole.trim().slice(0, 120)
      : existingThread?.target_role ||
        profile?.target_role ||
        branch.targetRoles[0] ||
        "Graduate Engineer";

  try {
    let contextSummary = "";
    if (includeContext) {
      const mentorState = await fetchCareerMentorState(
        supabase,
        user.id,
        branch.id,
        targetRole
      );
      contextSummary = mentorState.contextOverview.summaryText;
    }

    const priorMessages = existingThread?.messages ?? [];
    const mentorReply = await askCareerMentorWithGemini({
      branchName: branch.name,
      branchCode: branch.code,
      coreSubjects: branch.coreSubjects,
      toolsAndStandards: branch.toolsAndStandards,
      targetRole,
      topicMode,
      userMessage,
      conversationHistory: priorMessages,
      studentContextSummary: contextSummary || undefined,
    });

    const nowIso = new Date().toISOString();
    const newUserTurn: MentorMessage = {
      id: `usr-${Date.now()}`,
      role: "user",
      content: userMessage,
      createdAt: nowIso,
    };
    const newMentorTurn: MentorMessage = {
      id: `mnt-${Date.now() + 1}`,
      role: "mentor",
      content: mentorReply.reply,
      createdAt: new Date(Date.now() + 1).toISOString(),
      decisionMatrix: mentorReply.decisionMatrix,
      actionLinks: mentorReply.actionLinks,
      suggestedFollowUps: mentorReply.suggestedFollowUps,
      keyTakeaway: mentorReply.keyTakeaway,
    };

    const nextMessages = [...priorMessages, newUserTurn, newMentorTurn];

    if (existingThread) {
      const { data: updated, error: updateError } = await supabase
        .from("career_mentor_threads")
        .update({
          engineering_branch: branch.id,
          topic_mode: topicMode,
          target_role: targetRole,
          context_summary: contextSummary.slice(0, 1500),
          messages: nextMessages,
          model_used: mentorReply.modelUsed,
        })
        .eq("id", existingThread.id)
        .eq("user_id", user.id)
        .select("*")
        .single();

      if (updateError || !updated) {
        return NextResponse.json(
          { error: "Failed to save mentor reply." },
          { status: 500 }
        );
      }

      return NextResponse.json({ thread: updated });
    }

    const { data: created, error: insertError } = await supabase
      .from("career_mentor_threads")
      .insert({
        user_id: user.id,
        title: mentorReply.suggestedTitle,
        engineering_branch: branch.id,
        topic_mode: topicMode,
        target_role: targetRole,
        context_summary: contextSummary.slice(0, 1500),
        messages: nextMessages,
        pinned_takeaways: [],
        model_used: mentorReply.modelUsed,
      })
      .select("*")
      .single();

    if (insertError || !created) {
      return NextResponse.json(
        { error: "Failed to create mentor session." },
        { status: 500 }
      );
    }

    return NextResponse.json({ thread: created }, { status: 201 });
  } catch (err) {
    console.error("Career Mentor POST error:", err);
    if (isTransientGeminiError(err)) {
      return NextResponse.json(
        {
          error:
            "AI models are temporarily experiencing high demand. Please retry in a few seconds.",
        },
        { status: 503 }
      );
    }
    const message =
      err instanceof Error ? err.message : "Failed to consult AI Career Mentor.";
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
      { error: "Missing mentor thread ID." },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("career_mentor_threads")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json(
      { error: "Failed to delete mentor thread." },
      { status: 500 }
    );
  }

  return NextResponse.json({ deletedId: id });
}
