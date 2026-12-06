import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your EngineerReady AI student workspace.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; verified?: string }>;
}) {
  const params = await searchParams;
  return (
    <AuthForm
      mode="login"
      initialError={params.error}
      initialVerified={params.verified === "true"}
    />
  );
}
