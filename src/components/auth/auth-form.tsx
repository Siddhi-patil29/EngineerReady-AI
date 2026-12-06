"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Loader2,
  MailCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { ENGINEERING_BRANCHES } from "@/data/branches";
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

interface AuthFormProps {
  mode: "login" | "signup";
  defaultBranch?: string;
  initialError?: string;
  initialVerified?: boolean;
}

const GRADUATION_YEARS = ["2025", "2026", "2027", "2028", "2029", "2030"];

function formatInitialError(err?: string): string | null {
  if (!err) return null;
  if (err === "auth_callback_failed") {
    return "Email verification link could not be completed. Try signing in or request a new verification email below.";
  }
  return err;
}

export function AuthForm({
  mode,
  defaultBranch,
  initialError,
  initialVerified,
}: AuthFormProps) {
  const router = useRouter();
  const isSignup = mode === "signup";
  const supabaseReady = isSupabaseConfigured();

  const initialBranch = ENGINEERING_BRANCHES.some((b) => b.id === defaultBranch)
    ? (defaultBranch as string)
    : "cse-it";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [branch, setBranch] = useState(initialBranch);
  const [graduationYear, setGraduationYear] = useState("2027");
  const [showPassword, setShowPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [showResend, setShowResend] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    formatInitialError(initialError)
  );
  const [successMessage, setSuccessMessage] = useState<string | null>(
    initialVerified
      ? "Email verified successfully. You can now sign in."
      : null
  );

  async function handleResendVerification() {
    if (!email.trim()) {
      setErrorMessage("Enter your email address above to resend verification.");
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    setIsResending(true);
    setErrorMessage(null);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      setSuccessMessage(
        `Verification email re-sent to ${email.trim()}. Check your inbox and Spam/Promotions folder.`
      );
    } catch {
      setErrorMessage("Unable to resend verification email right now.");
    } finally {
      setIsResending(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!email.trim() || !password) {
      setErrorMessage("Please enter both your email address and password.");
      return;
    }

    if (isSignup && !fullName.trim()) {
      setErrorMessage("Please enter your full name.");
      return;
    }

    if (password.length < 8) {
      setErrorMessage("Password must be at least 8 characters long.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setErrorMessage(
        "Supabase authentication is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local to enable live sign-in, or explore the Dashboard Preview directly."
      );
      return;
    }

    setIsLoading(true);
    try {
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: {
              full_name: fullName.trim(),
              engineering_branch: branch,
              graduation_year: Number(graduationYear),
            },
          },
        });

        if (error) {
          setErrorMessage(error.message);
          return;
        }

        if (data.session) {
          router.push("/dashboard");
          router.refresh();
          return;
        }

        if (
          data.user &&
          Array.isArray(data.user.identities) &&
          data.user.identities.length === 0
        ) {
          setErrorMessage(
            "An account with this email already exists. Try signing in or resend the verification email below."
          );
          setShowResend(true);
          return;
        }

        setShowResend(true);
        setSuccessMessage(
          `Verification link sent to ${email.trim()}. Open the link in this browser (also check Spam/Promotions), then sign in.`
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          if (error.message.toLowerCase().includes("email not confirmed")) {
            setShowResend(true);
            setErrorMessage(
              "Your email is not verified yet. Check your inbox/Spam folder or click 'Resend verification email' below."
            );
          } else {
            setErrorMessage(error.message);
          }
          return;
        }

        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setErrorMessage(
        "An unexpected network error occurred. Please verify your connection and try again."
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-6">
        <h2 className="text-2xl font-bold tracking-tight text-navy-900">
          {isSignup ? "Create your student account" : "Sign in to EngineerReady"}
        </h2>
        <p className="mt-1.5 text-sm text-slate-600">
          {isSignup
            ? "Set your engineering branch to personalize your career dashboard."
            : "Welcome back. Enter your credentials to access your dashboard."}
        </p>
      </div>

      {!supabaseReady && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-blue-200 bg-electric-50 p-3.5 text-xs leading-relaxed text-navy-800">
          <Info className="h-4 w-4 text-electric-500 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-navy-900">
              Supabase Env Setup Pending
            </p>
            <p className="mt-0.5 text-slate-600">
              Live authentication activates once{" "}
              <code className="font-mono text-[11px] bg-white px-1 py-0.5 rounded border border-blue-100">
                .env.local
              </code>{" "}
              is configured. You can inspect the UI now via{" "}
              <Link
                href="/dashboard"
                className="font-semibold text-electric-500 hover:underline"
              >
                Dashboard Preview
              </Link>
              .
            </p>
          </div>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs leading-relaxed text-red-800"
        >
          <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs leading-relaxed text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{successMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {isSignup && (
          <div className="space-y-1.5">
            <Label htmlFor="full-name">Full Name</Label>
            <Input
              id="full-name"
              type="text"
              placeholder="e.g. Aarav Kulkarni"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              autoComplete="name"
              required
            />
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="email">University or Personal Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@university.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            {isSignup ? (
              <span className="text-[11px] text-slate-400">Min. 8 characters</span>
            ) : (
              <Link
                href="/forgot-password"
                className="text-[11px] font-semibold text-electric-500 hover:underline"
              >
                Forgot password?
              </Link>
            )}
          </div>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isSignup ? "new-password" : "current-password"}
              className="pr-10"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {isSignup && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="branch">Engineering Branch</Label>
              <Select value={branch} onValueChange={setBranch}>
                <SelectTrigger id="branch">
                  <SelectValue placeholder="Select branch" />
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
              <Label htmlFor="grad-year">Graduation Year</Label>
              <Select value={graduationYear} onValueChange={setGraduationYear}>
                <SelectTrigger id="grad-year">
                  <SelectValue placeholder="Select year" />
                </SelectTrigger>
                <SelectContent>
                  {GRADUATION_YEARS.map((year) => (
                    <SelectItem key={year} value={year}>
                      Class of {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        <Button
          type="submit"
          variant="electric"
          size="lg"
          className="w-full mt-2"
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {isSignup ? "Creating account..." : "Signing in..."}
            </>
          ) : (
            <>
              {isSignup ? "Create Account" : "Sign In"}
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>

        {showResend && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full"
            disabled={isResending}
            onClick={handleResendVerification}
          >
            {isResending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Sending verification email...
              </>
            ) : (
              <>
                <MailCheck className="h-3.5 w-3.5" />
                Resend verification email
              </>
            )}
          </Button>
        )}
      </form>

      <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
        {isSignup ? (
          <>
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-electric-500 hover:underline"
            >
              Sign in
            </Link>
          </>
        ) : (
          <>
            New to EngineerReady AI?{" "}
            <Link
              href="/signup"
              className="font-semibold text-electric-500 hover:underline"
            >
              Create free account
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
