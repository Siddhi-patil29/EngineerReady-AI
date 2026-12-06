import { createClient } from "@/lib/supabase/server";
import type { DashboardUserSummary } from "@/components/dashboard/topbar";

export async function getDashboardUser(): Promise<DashboardUserSummary> {
  const fallbackUser: DashboardUserSummary = {
    userId: null,
    isAuthenticated: false,
    fullName: "Engineering Student",
    email: null,
    branchId: "cse-it",
    graduationYear: 2027,
    targetRole: null,
  };

  const supabase = await createClient();
  if (!supabase) {
    return fallbackUser;
  }

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return fallbackUser;
    }

    const metadata = user.user_metadata ?? {};
    const fallbackName =
      typeof metadata.full_name === "string" && metadata.full_name.trim()
        ? metadata.full_name.trim()
        : user.email?.split("@")[0] ?? "Engineering Student";
    const fallbackBranch =
      typeof metadata.engineering_branch === "string"
        ? metadata.engineering_branch
        : "cse-it";
    const fallbackYear =
      typeof metadata.graduation_year === "number"
        ? metadata.graduation_year
        : 2027;

    const { data: profile } = await supabase
      .from("student_profiles")
      .select("full_name, email, engineering_branch, graduation_year, target_role")
      .eq("id", user.id)
      .maybeSingle();

    if (profile) {
      return {
        userId: user.id,
        isAuthenticated: true,
        fullName: profile.full_name || fallbackName,
        email: profile.email || user.email || null,
        branchId: profile.engineering_branch || fallbackBranch,
        graduationYear: profile.graduation_year || fallbackYear,
        targetRole: profile.target_role ?? null,
      };
    }

    return {
      userId: user.id,
      isAuthenticated: true,
      fullName: fallbackName,
      email: user.email ?? null,
      branchId: fallbackBranch,
      graduationYear: fallbackYear,
      targetRole: null,
    };
  } catch {
    return fallbackUser;
  }
}
