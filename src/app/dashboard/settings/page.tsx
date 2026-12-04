import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Database, KeyRound, ShieldAlert, User } from "lucide-react";
import { getDashboardUser } from "@/lib/supabase/user";
import { ENGINEERING_BRANCHES } from "@/data/branches";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Profile & Settings",
  description: "Student profile details and platform environment readiness.",
};

export default async function SettingsPage() {
  const user = await getDashboardUser();
  const supabaseConfigured = isSupabaseConfigured();
  const geminiConfigured = Boolean(
    process.env.GEMINI_API_KEY &&
      !process.env.GEMINI_API_KEY.includes("your-gemini-api-key")
  );

  const branch =
    ENGINEERING_BRANCHES.find((b) => b.id === user.branchId) ??
    ENGINEERING_BRANCHES[0];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-navy-900">
          Profile & Settings
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Review your student profile details and server-side integration status.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-electric-500" />
              <CardTitle className="text-lg">Student Account</CardTitle>
            </div>
            <CardDescription>
              {user.isAuthenticated
                ? "Authenticated via Supabase Auth"
                : "Currently viewing in Guest Preview Mode"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">Full Name</p>
                <p className="font-semibold text-navy-900 mt-0.5">
                  {user.fullName}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Email</p>
                <p className="font-semibold text-navy-900 mt-0.5 truncate">
                  {user.email ?? "Not signed in"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Engineering Branch</p>
                <p className="font-semibold text-navy-900 mt-0.5">
                  {branch.code} ({branch.shortName})
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Graduation Year</p>
                <p className="font-semibold text-navy-900 mt-0.5">
                  Class of {user.graduationYear}
                </p>
              </div>
            </div>

            {!user.isAuthenticated && (
              <div className="flex items-center gap-3">
                <Button variant="electric" size="sm" asChild>
                  <Link href="/signup">Create Account</Link>
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/login">Sign In</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-electric-500" />
              <CardTitle className="text-lg">
                Backend & Security Readiness
              </CardTitle>
            </div>
            <CardDescription>
              Checked safely on the server; API secrets are never exposed to the
              browser.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5">
              <div className="flex items-center gap-2.5">
                {supabaseConfigured ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : (
                  <ShieldAlert className="h-4 w-4 text-amber-600" />
                )}
                <div>
                  <p className="text-sm font-semibold text-navy-900">
                    Supabase Auth & PostgreSQL
                  </p>
                  <p className="text-xs text-slate-500">
                    NEXT_PUBLIC_SUPABASE_URL & ANON_KEY
                  </p>
                </div>
              </div>
              <Badge variant={supabaseConfigured ? "success" : "warning"}>
                {supabaseConfigured ? "Configured" : "Pending Setup"}
              </Badge>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5">
              <div className="flex items-center gap-2.5">
                <KeyRound
                  className={
                    geminiConfigured
                      ? "h-4 w-4 text-emerald-600"
                      : "h-4 w-4 text-slate-400"
                  }
                />
                <div>
                  <p className="text-sm font-semibold text-navy-900">
                    Gemini API (Server-Side)
                  </p>
                  <p className="text-xs text-slate-500">
                    GEMINI_API_KEY (used starting Phase 2)
                  </p>
                </div>
              </div>
              <Badge variant={geminiConfigured ? "success" : "secondary"}>
                {geminiConfigured ? "Configured" : "Optional in Phase 1"}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
