"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, Save } from "lucide-react";
import { ENGINEERING_BRANCHES } from "@/data/branches";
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

const GRADUATION_YEARS = ["2025", "2026", "2027", "2028", "2029", "2030"];

interface ProfileFormProps {
  user: DashboardUserSummary;
}

export function ProfileForm({ user }: ProfileFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(user.fullName);
  const [branch, setBranch] = useState(
    ENGINEERING_BRANCHES.some((b) => b.id === user.branchId)
      ? user.branchId
      : "cse-it"
  );
  const [graduationYear, setGraduationYear] = useState(
    String(user.graduationYear || 2027)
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

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    setSaving(true);

    try {
      const result = await updateStudentProfileAction({
        fullName,
        engineeringBranch: branch,
        graduationYear: Number(graduationYear),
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
          <Select value={branch} onValueChange={setBranch}>
            <SelectTrigger id="profile-branch">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ENGINEERING_BRANCHES.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.code} — {b.shortName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="profile-year">Graduation Year</Label>
          <Select value={graduationYear} onValueChange={setGraduationYear}>
            <SelectTrigger id="profile-year">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {GRADUATION_YEARS.map((y) => (
                <SelectItem key={y} value={y}>
                  Class of {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="profile-role">Target Role (Optional)</Label>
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
