"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { resolveBranch } from "@/data/branches";

export interface ProfileActionResult {
  ok: boolean;
  message: string;
}

export async function updateStudentProfileAction(formData: {
  fullName: string;
  engineeringBranch: string;
  graduationYear: number;
  targetRole: string;
}): Promise<ProfileActionResult> {
  const supabase = await createClient();
  if (!supabase) {
    return {
      ok: false,
      message: "Supabase is not configured in this environment.",
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      message: "Please sign in to save your student profile.",
    };
  }

  const trimmedName = formData.fullName.trim();
  if (trimmedName.length < 2 || trimmedName.length > 120) {
    return {
      ok: false,
      message: "Full name must be between 2 and 120 characters.",
    };
  }

  const rawBranch = formData.engineeringBranch.trim();
  if (rawBranch.length < 2 || rawBranch.length > 80) {
    return {
      ok: false,
      message: "Please select or enter a valid engineering branch (2–80 characters).",
    };
  }
  const branchId = resolveBranch(rawBranch).id;

  const year = Number(formData.graduationYear);
  if (!Number.isInteger(year) || year < 2020 || year > 2040) {
    return {
      ok: false,
      message: "Graduation year must be between 2020 and 2040.",
    };
  }

  const trimmedRole = formData.targetRole.trim().slice(0, 120);

  const { error } = await supabase.from("student_profiles").upsert(
    {
      id: user.id,
      full_name: trimmedName,
      email: user.email ?? "",
      engineering_branch: branchId,
      graduation_year: year,
      target_role: trimmedRole || null,
    },
    { onConflict: "id" }
  );

  if (error) {
    return {
      ok: false,
      message: error.message || "Failed to update student profile.",
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/settings");
  revalidatePath("/dashboard/communication-coach");

  return {
    ok: true,
    message: "Profile saved to Supabase.",
  };
}
