"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Menu, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SidebarNav } from "@/components/dashboard/sidebar-nav";
import { ThemeToggle } from "@/components/shared/theme-toggle";

export interface DashboardUserSummary {
  userId: string | null;
  isAuthenticated: boolean;
  hasConfiguredProfile?: boolean;
  fullName: string;
  email: string | null;
  branchId: string;
  graduationYear: number | null;
  academicYear?: number | null;
  currentSemester?: number | null;
  dailyGoalMinutes?: number;
  targetRole: string | null;
}

interface TopbarProps {
  user: DashboardUserSummary;
}

export function Topbar({ user }: TopbarProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const router = useRouter();

  const initials = user.fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "ER";

  async function handleSignOut() {
    const supabase = createClient();
    if (!supabase) return;
    setSigningOut(true);
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
    setSigningOut(false);
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-3">
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-navy-900 lg:hidden hover:bg-slate-50 cursor-pointer"
              aria-label="Open sidebar navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0">
            <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
            <SidebarNav onNavigate={() => setSheetOpen(false)} />
          </SheetContent>
        </Sheet>

        <div className="flex items-center gap-2.5">
          <h1 className="text-sm font-semibold text-navy-900 sm:text-base">
            Student Workspace
          </h1>
          <Badge variant={user.isAuthenticated ? "success" : "electric"} className="hidden sm:inline-flex">
            {user.isAuthenticated ? "Signed In" : "Preview Mode"}
          </Badge>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        <ThemeToggle />
        {user.isAuthenticated ? (
          <>
            <div className="hidden text-right sm:block">
              <p className="text-xs font-semibold text-navy-900 leading-none">
                {user.fullName}
              </p>
              <p className="mt-1 text-[11px] text-slate-500 leading-none">
                {user.email}
              </p>
            </div>
            <Avatar className="h-8 w-8 border border-slate-200">
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <Button
              variant="outline"
              size="sm"
              onClick={handleSignOut}
              disabled={signingOut}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/login">
                <User className="h-3.5 w-3.5" />
                Sign in
              </Link>
            </Button>
            <Button variant="electric" size="sm" asChild>
              <Link href="/signup">Create Account</Link>
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}
