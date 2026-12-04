import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Create Account",
  description:
    "Create your EngineerReady AI student account across any engineering branch.",
};

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ branch?: string }>;
}) {
  const params = await searchParams;
  return <AuthForm mode="signup" defaultBranch={params.branch} />;
}
