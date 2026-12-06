import { NextResponse } from "next/server";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim().slice(0, 120) : "";
  const email =
    typeof body.email === "string" ? body.email.trim().slice(0, 160) : "";
  const category =
    typeof body.category === "string"
      ? body.category.trim().slice(0, 60)
      : "general";
  const message =
    typeof body.message === "string" ? body.message.trim().slice(0, 2500) : "";

  if (name.length < 2) {
    return NextResponse.json(
      { error: "Please enter your name (at least 2 characters)." },
      { status: 400 }
    );
  }

  if (!EMAIL_REGEX.test(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  if (message.length < 10) {
    return NextResponse.json(
      { error: "Please write a clear message (at least 10 characters)." },
      { status: 400 }
    );
  }

  const webhookUrl = process.env.SUPPORT_WEBHOOK_URL?.trim();
  let forwarded = false;

  if (webhookUrl && webhookUrl.startsWith("https://")) {
    try {
      const hookRes = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "EngineerReady AI Contact Form",
          name,
          email,
          category,
          message,
          submittedAt: new Date().toISOString(),
        }),
      });
      forwarded = hookRes.ok;
    } catch {
      forwarded = false;
    }
  }

  return NextResponse.json({
    ok: true,
    forwarded,
    referenceId: `ER-${Date.now().toString(36).toUpperCase()}`,
    message: forwarded
      ? "Your feedback has been submitted to our support inbox."
      : "Your message passed validation cleanly. Use the direct email option below if immediate follow-up is required.",
  });
}
