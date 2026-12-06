import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ENGINEERING_BRANCHES } from "@/data/branches";
import { isGeminiConfigured, transcribeAudioWithGemini } from "@/lib/gemini/client";

const MAX_AUDIO_BYTES = 10 * 1024 * 1024; // 10 MB

function normalizeAudioMimeType(rawType: string): string {
  const base = rawType.split(";")[0]?.trim().toLowerCase() ?? "";
  if (
    base === "audio/webm" ||
    base === "audio/mp4" ||
    base === "audio/ogg" ||
    base === "audio/wav" ||
    base === "audio/mpeg" ||
    base === "audio/aac"
  ) {
    return base;
  }
  if (base === "video/webm") {
    return "audio/webm";
  }
  return "audio/webm";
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
      { error: "Please sign in to use voice dictation." },
      { status: 401 }
    );
  }

  if (!isGeminiConfigured()) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY is not configured on the server." },
      { status: 503 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid audio upload payload." },
      { status: 400 }
    );
  }

  const file = formData.get("audio");
  if (!(file instanceof Blob)) {
    return NextResponse.json(
      { error: "No audio recording was received." },
      { status: 400 }
    );
  }

  if (file.size === 0) {
    return NextResponse.json(
      { error: "Recorded audio clip was empty. Please try speaking again." },
      { status: 400 }
    );
  }

  if (file.size > MAX_AUDIO_BYTES) {
    return NextResponse.json(
      { error: "Audio clip exceeds the 10 MB limit. Keep answers under ~3 minutes." },
      { status: 413 }
    );
  }

  const branchId = formData.get("branchId");
  const branch =
    typeof branchId === "string"
      ? ENGINEERING_BRANCHES.find((b) => b.id === branchId)
      : undefined;

  try {
    const arrayBuffer = await file.arrayBuffer();
    const base64Audio = Buffer.from(arrayBuffer).toString("base64");
    const mimeType = normalizeAudioMimeType(file.type || "audio/webm");

    const transcript = await transcribeAudioWithGemini({
      base64Audio,
      mimeType,
      branchName: branch?.name,
    });

    if (!transcript) {
      return NextResponse.json(
        {
          transcript: "",
          warning:
            "No intelligible speech was detected in the recording. Check your microphone input and try again.",
        },
        { status: 200 }
      );
    }

    return NextResponse.json({ transcript });
  } catch {
    return NextResponse.json(
      { error: "Failed to transcribe audio. Please retry or type your response." },
      { status: 502 }
    );
  }
}
