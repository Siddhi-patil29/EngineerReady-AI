import { createClient } from "@/lib/supabase/server";
import type { DashboardUserSummary } from "@/components/dashboard/topbar";

export async function getDashboardUser(): Promise<DashboardUserSummary> {
  const fallbackUser: DashboardUserSummary = {
    isAuthenticated: false,
    fullName: "Engineering Student",
    email: null,
    branchId: "cse-it",
    graduationYear: 2027,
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
    return {
      isAuthenticated: true,
      fullName:
        typeof metadata.full_name === "string" && metadata.full_name.trim()
          ? metadata.full_name
          : user.email?.split("@")[0] ?? "Engineering Student",
      email: user.email ?? null,
      branchId:
        typeof metadata.engineering_branch === "string"
          ? metadata.engineering_branch
          : "cse-it",
      graduationYear:
        typeof metadata.graduation_year === "number"
          ? metadata.graduation_year
          : 2027,
    };
  } catch {
    return fallbackUser;
  }
}
