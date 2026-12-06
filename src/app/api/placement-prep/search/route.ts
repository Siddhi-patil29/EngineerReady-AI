import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { resolveBranch } from "@/data/branches";
import {
  searchInternshipsAndJobs,
  type OpportunityTypeFilter,
} from "@/lib/placement/search";

const VALID_OPPORTUNITY_TYPES = new Set<OpportunityTypeFilter>([
  "all",
  "internship",
  "full_time",
  "campus_get",
]);

async function handleSearch(
  rawQuery: string | null,
  rawBranch: string | null,
  rawType: string | null,
  rawLocation: string | null
) {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("student_profiles")
    .select("engineering_branch")
    .eq("id", user.id)
    .maybeSingle();

  const branch = resolveBranch(
    rawBranch?.trim() || profile?.engineering_branch || "cse"
  );

  const opportunityType: OpportunityTypeFilter =
    rawType && VALID_OPPORTUNITY_TYPES.has(rawType as OpportunityTypeFilter)
      ? (rawType as OpportunityTypeFilter)
      : "all";

  try {
    const result = await searchInternshipsAndJobs({
      query: rawQuery?.trim() || undefined,
      branchId: branch.id,
      opportunityType,
      location: rawLocation?.trim() || undefined,
    });
    return NextResponse.json(result);
  } catch (err) {
    console.error("Placement search error:", err);
    return NextResponse.json(
      { error: "Failed to search internships and job openings." },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  return handleSearch(
    searchParams.get("query"),
    searchParams.get("branchId"),
    searchParams.get("opportunityType"),
    searchParams.get("location")
  );
}

export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }

  return handleSearch(
    typeof body.query === "string" ? body.query : null,
    typeof body.branchId === "string" ? body.branchId : null,
    typeof body.opportunityType === "string" ? body.opportunityType : null,
    typeof body.location === "string" ? body.location : null
  );
}
