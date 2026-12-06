import type { Metadata } from "next";
import { Database, KeyRound, ShieldCheck, User } from "lucide-react";
import { getDashboardUser } from "@/lib/supabase/user";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isGeminiConfigured } from "@/lib/gemini/client";
import { ProfileForm } from "@/components/dashboard/profile-form";
import { DataDeletionCard } from "@/components/dashboard/data-deletion-card";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Profile & Settings",
  description: "Manage your student profile and inspect backend readiness.",
};

export default async function SettingsPage() {
  const user = await getDashboardUser();
  const supabaseConfigured = isSupabaseConfigured();
  const geminiConfigured = isGeminiConfigured();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-navy-900">
          Profile &amp; Settings
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Manage your engineering track details and inspect server-side
          integrations.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-electric-500" />
              <CardTitle className="text-lg">Student Profile</CardTitle>
            </div>
            <CardDescription>
              {user.isAuthenticated
                ? "Changes are saved directly to your Supabase profile."
                : "Sign in to edit and persist your branch and target role."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ProfileForm user={user} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-electric-500" />
              <CardTitle className="text-lg">
                Backend &amp; Security Readiness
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
                <ShieldCheck
                  className={
                    supabaseConfigured
                      ? "h-4 w-4 text-emerald-600"
                      : "h-4 w-4 text-amber-600"
                  }
                />
                <div>
                  <p className="text-sm font-semibold text-navy-900">
                    Supabase Auth &amp; PostgreSQL
                  </p>
                  <p className="text-xs text-slate-500">
                    NEXT_PUBLIC_SUPABASE_URL &amp; ANON_KEY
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
                      : "h-4 w-4 text-amber-600"
                  }
                />
                <div>
                  <p className="text-sm font-semibold text-navy-900">
                    Gemini API (Server-Side)
                  </p>
                  <p className="text-xs text-slate-500">
                    GEMINI_API_KEY (powers AI Communication Coach)
                  </p>
                </div>
              </div>
              <Badge variant={geminiConfigured ? "success" : "warning"}>
                {geminiConfigured ? "Configured" : "Key Needed"}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            Data Management &amp; Deletion
          </CardTitle>
          <CardDescription>
            Clear all saved practice sessions, resumes, tests, and roadmaps or
            scrub your personal profile data under your Privacy Policy controls.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DataDeletionCard isAuthenticated={user.isAuthenticated} />
        </CardContent>
      </Card>
    </div>
  );
}
