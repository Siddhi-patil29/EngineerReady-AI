"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, Save } from "lucide-react";
import { resolveBranch } from "@/data/branches";
import { BranchSelect } from "@/components/shared/branch-select";
import type { DashboardUserSummary } from "@/components/dashboard/topbar";
import { updateStudentProfileAction } from "@/app/dashboard/settings/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const BASE_GRADUATION_YEARS = [
  "2024",
  "2025",
  "2026",
  "2027",
  "2028",
  "2029",
  "2030",
  "2031",
  "2032",
];

function buildGraduationYearOptions(userGradYear: number | null): string[] {
  const set = new Set(BASE_GRADUATION_YEARS);
  if (userGradYear && userGradYear >= 2020 && userGradYear <= 2040) {
    set.add(String(userGradYear));
  }
  return Array.from(set).sort();
}

interface ProfileFormProps {
  user: DashboardUserSummary;
}

export function ProfileForm({ user }: ProfileFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(user.fullName);
  const [branch, setBranch] = useState(resolveBranch(user.branchId).id);
  const [graduationYear, setGraduationYear] = useState(
    String(user.graduationYear ?? new Date().getFullYear() + 1)
  );
  const [academicYear, setAcademicYear] = useState(
    String(user.academicYear ?? 3)
  );
  const [currentSemester, setCurrentSemester] = useState(
    String(user.currentSemester ?? 5)
  );
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(
    String(user.dailyGoalMinutes ?? 30)
  );
  const [targetRole, setTargetRole] = useState(user.targetRole ?? "");

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  if (!user.isAuthenticated) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm">
          <div>
            <p className="text-xs text-slate-500">Full Name</p>
            <p className="font-semibold text-navy-900 mt-0.5">{user.fullName}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Email</p>
            <p className="font-semibold text-navy-900 mt-0.5 truncate">
              Not signed in
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Status</p>
            <p className="font-semibold text-navy-900 mt-0.5">
              Guest Preview Mode
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Persistence</p>
            <p className="font-semibold text-navy-900 mt-0.5">
              Sign in required
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="electric" size="sm" asChild>
            <Link href="/signup">Create Account</Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link href="/login">Sign In</Link>
          </Button>
        </div>
      </div>
    );
  }

  const graduationYearOptions = buildGraduationYearOptions(user.graduationYear);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setFeedback(null);
    setSaving(true);

    try {
      const result = await updateStudentProfileAction({
        fullName,
        engineeringBranch: branch,
        graduationYear: Number(graduationYear),
        academicYear: Number(academicYear),
        currentSemester: Number(currentSemester),
        dailyGoalMinutes: Number(dailyGoalMinutes),
        targetRole,
      });
      setFeedback(result);
      if (result.ok) {
        router.refresh();
      }
    } catch {
      setFeedback({
        ok: false,
        message: "Unable to save profile right now. Please try again.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {feedback && (
        <div
          role={feedback.ok ? "status" : "alert"}
          className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
            feedback.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="profile-name">Full Name</Label>
        <Input
          id="profile-name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="profile-email">Email Address</Label>
        <Input id="profile-email" value={user.email ?? ""} disabled />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="profile-branch">Engineering Branch</Label>
          <BranchSelect
            id="profile-branch"
            value={branch}
            onValueChange={setBranch}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="profile-year">Graduation Year</Label>
          <Select value={graduationYear} onValueChange={setGraduationYear}>
            <SelectTrigger id="profile-year">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {graduationYearOptions.map((y) => (
                <SelectItem key={y} value={y}>
                  Class of {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="profile-acad-year">Academic Year</Label>
          <Select value={academicYear} onValueChange={setAcademicYear}>
            <SelectTrigger id="profile-acad-year">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">1st Year (FY)</SelectItem>
              <SelectItem value="2">2nd Year (SY)</SelectItem>
              <SelectItem value="3">3rd Year (TY)</SelectItem>
              <SelectItem value="4">4th / Final Year</SelectItem>
              <SelectItem value="5">5th Year (Dual/M.Tech)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="profile-sem">Current Semester</Label>
          <Select value={currentSemester} onValueChange={setCurrentSemester}>
            <SelectTrigger id="profile-sem">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((s) => (
                <SelectItem key={s} value={String(s)}>
                  Semester {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="profile-daily-goal">Daily Practice Goal</Label>
          <Select value={dailyGoalMinutes} onValueChange={setDailyGoalMinutes}>
            <SelectTrigger id="profile-daily-goal">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="15">15 mins / day</SelectItem>
              <SelectItem value="30">30 mins / day</SelectItem>
              <SelectItem value="45">45 mins / day</SelectItem>
              <SelectItem value="60">60 mins / day</SelectItem>
              <SelectItem value="90">90 mins / day</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="profile-role">Career Goal / Target Role (Optional)</Label>
        <Input
          id="profile-role"
          placeholder="e.g. Embedded Firmware Engineer, Backend Developer"
          value={targetRole}
          onChange={(e) => setTargetRole(e.target.value)}
          maxLength={120}
        />
      </div>

      <Button type="submit" variant="electric" size="sm" disabled={saving}>
        {saving ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Saving...
          </>
        ) : (
          <>
            <Save className="h-3.5 w-3.5" />
            Save Profile
          </>
        )}
      </Button>
    </form>
  );
}
