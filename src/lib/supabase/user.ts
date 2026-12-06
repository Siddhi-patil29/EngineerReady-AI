import { createClient } from "@/lib/supabase/server";
import type { DashboardUserSummary } from "@/components/dashboard/topbar";

function deriveAcademicYearAndSem(
  graduationYear: number | null,
  explicitYear?: unknown,
  explicitSemester?: unknown
): { academicYear: number | null; currentSemester: number | null } {
  const yearNum = Number(explicitYear);
  const semNum = Number(explicitSemester);

  if (
    Number.isInteger(yearNum) &&
    yearNum >= 1 &&
    yearNum <= 5 &&
    Number.isInteger(semNum) &&
    semNum >= 1 &&
    semNum <= 10
  ) {
    return { academicYear: yearNum, currentSemester: semNum };
  }

  if (!graduationYear) {
    return { academicYear: null, currentSemester: null };
  }

  const now = new Date();
  const currentCalendarYear = now.getFullYear();
  const isOddSemSeason = now.getMonth() >= 6; // Jul-Dec typically odd sems (1,3,5,7)
  const yearsRemaining = Math.max(0, graduationYear - currentCalendarYear);
  const academicYear = Math.max(
    1,
    Math.min(4, 4 - yearsRemaining + (isOddSemSeason ? 1 : 0))
  );
  const currentSemester = Math.max(
    1,
    Math.min(8, academicYear * 2 - (isOddSemSeason ? 1 : 0))
  );

  return {
    academicYear:
      Number.isInteger(yearNum) && yearNum >= 1 && yearNum <= 5
        ? yearNum
        : academicYear,
    currentSemester:
      Number.isInteger(semNum) && semNum >= 1 && semNum <= 10
        ? semNum
        : currentSemester,
  };
}

export async function getDashboardUser(): Promise<DashboardUserSummary> {
  const fallbackUser: DashboardUserSummary = {
    userId: null,
    isAuthenticated: false,
    hasConfiguredProfile: false,
    fullName: "Guest Student",
    email: null,
    branchId: "cse",
    graduationYear: null,
    academicYear: null,
    currentSemester: null,
    dailyGoalMinutes: 30,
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
    const metaBranch =
      typeof metadata.engineering_branch === "string" &&
      metadata.engineering_branch.trim()
        ? metadata.engineering_branch.trim()
        : null;
    const metaYear =
      typeof metadata.graduation_year === "number"
        ? metadata.graduation_year
        : null;
    const metaGoal = Number(metadata.daily_goal_minutes);
    const dailyGoalMinutes =
      Number.isFinite(metaGoal) && metaGoal >= 10 && metaGoal <= 240
        ? Math.round(metaGoal)
        : 30;

    const { data: profile } = await supabase
      .from("student_profiles")
      .select("full_name, email, engineering_branch, graduation_year, target_role")
      .eq("id", user.id)
      .maybeSingle();

    const effectiveBranch =
      profile?.engineering_branch?.trim() || metaBranch || "cse";
    const effectiveGradYear =
      typeof profile?.graduation_year === "number"
        ? profile.graduation_year
        : metaYear;

    const { academicYear, currentSemester } = deriveAcademicYearAndSem(
      effectiveGradYear,
      metadata.academic_year,
      metadata.current_semester
    );

    return {
      userId: user.id,
      isAuthenticated: true,
      hasConfiguredProfile: Boolean(
        profile?.engineering_branch || metaBranch
      ),
      fullName: profile?.full_name || fallbackName,
      email: profile?.email || user.email || null,
      branchId: effectiveBranch,
      graduationYear: effectiveGradYear,
      academicYear,
      currentSemester,
      dailyGoalMinutes,
      targetRole: profile?.target_role ?? null,
    };
  } catch {
    return fallbackUser;
  }
}
