import { GoogleGenAI } from "@google/genai";
import { resolveBranch } from "@/data/branches";
import { GEMINI_COACH_MODEL, isGeminiConfigured } from "@/lib/gemini/client";
import {
  buildPortalLinks,
  getBranchTargetCompanies,
  type LiveJobOpening,
  type OpportunitySearchResult,
  type OpportunityTypeFilter,
} from "@/lib/placement/catalog";

export type {
  LiveJobOpening,
  OpportunitySearchResult,
  OpportunityTypeFilter,
  PortalSearchLink,
  TargetCompanyItem,
} from "@/lib/placement/catalog";

async function fetchJsonWithTimeout(
  url: string,
  timeoutMs = 5500
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as unknown;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchRemotiveJobs(
  query: string,
  opportunityType: OpportunityTypeFilter
): Promise<LiveJobOpening[]> {
  const searchTerms =
    opportunityType === "internship" && !query.toLowerCase().includes("intern")
      ? `${query} intern`
      : query;
  const raw = await fetchJsonWithTimeout(
    `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(
      searchTerms
    )}&limit=12`
  );
  if (!raw || typeof raw !== "object") return [];
  const jobs = (raw as { jobs?: unknown[] }).jobs;
  if (!Array.isArray(jobs)) return [];

  return jobs
    .slice(0, 10)
    .map((item) => {
      const j = (item ?? {}) as Record<string, unknown>;
      const title = typeof j.title === "string" ? j.title.trim() : "";
      const company =
        typeof j.company_name === "string" ? j.company_name.trim() : "";
      const url = typeof j.url === "string" ? j.url.trim() : "";
      if (!title || !company || !url) return null;

      const rawType = typeof j.job_type === "string" ? j.job_type.toLowerCase() : "";
      const isIntern =
        title.toLowerCase().includes("intern") || rawType.includes("intern");

      const opening: LiveJobOpening = {
        id: `remotive-${String(j.id ?? title)}`,
        title,
        company,
        location:
          typeof j.candidate_required_location === "string" &&
          j.candidate_required_location.trim()
            ? j.candidate_required_location.trim()
            : "Remote",
        type: isIntern ? "Internship" : "Remote",
        source: "Remotive",
        url,
        publishedAt:
          typeof j.publication_date === "string" ? j.publication_date : null,
        tags: Array.isArray(j.tags)
          ? j.tags.filter((t): t is string => typeof t === "string").slice(0, 4)
          : [],
        compensation:
          typeof j.salary === "string" && j.salary.trim()
            ? j.salary.trim()
            : undefined,
      };
      return opening;
    })
    .filter((item): item is LiveJobOpening => item !== null);
}

async function fetchArbeitnowJobs(
  query: string,
  opportunityType: OpportunityTypeFilter,
  location: string
): Promise<LiveJobOpening[]> {
  const raw = await fetchJsonWithTimeout(
    "https://www.arbeitnow.com/api/job-board-api"
  );
  if (!raw || typeof raw !== "object") return [];
  const rows = (raw as { data?: unknown[] }).data;
  if (!Array.isArray(rows)) return [];

  const tokens = query
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
  const locLower = location.toLowerCase().trim();

  const matches: LiveJobOpening[] = [];
  for (const row of rows) {
    const j = (row ?? {}) as Record<string, unknown>;
    const title = typeof j.title === "string" ? j.title.trim() : "";
    const company =
      typeof j.company_name === "string" ? j.company_name.trim() : "";
    const url = typeof j.url === "string" ? j.url.trim() : "";
    if (!title || !company || !url) continue;

    const tags = Array.isArray(j.tags)
      ? j.tags.filter((t): t is string => typeof t === "string")
      : [];
    const jobLoc = typeof j.location === "string" ? j.location.trim() : "Remote";
    const remoteFlag = Boolean(j.remote);
    const haystack = `${title} ${company} ${tags.join(" ")} ${jobLoc}`.toLowerCase();

    const tokenHit =
      tokens.length === 0 || tokens.some((tk) => haystack.includes(tk));
    if (!tokenHit) continue;

    const isIntern =
      haystack.includes("intern") ||
      haystack.includes("working student") ||
      haystack.includes("trainee");

    if (opportunityType === "internship" && !isIntern) continue;
    if (
      locLower &&
      locLower !== "anywhere" &&
      !jobLoc.toLowerCase().includes(locLower) &&
      !(locLower === "remote" && remoteFlag)
    ) {
      if (locLower === "india" && !haystack.includes("india") && !remoteFlag) {
        continue;
      }
    }

    matches.push({
      id: `arbeitnow-${String(j.slug ?? title)}`,
      title,
      company,
      location: remoteFlag ? `${jobLoc} (Remote)` : jobLoc,
      type: isIntern ? "Internship" : "Full-Time",
      source: "Arbeitnow",
      url,
      publishedAt:
        typeof j.created_at === "number"
          ? new Date(j.created_at * 1000).toISOString()
          : null,
      tags: tags.slice(0, 4),
    });

    if (matches.length >= 8) break;
  }

  return matches;
}

async function fetchGeminiGroundedSearch(
  query: string,
  branchName: string,
  opportunityType: OpportunityTypeFilter,
  location: string
): Promise<{
  summary: string | null;
  links: Array<{ title: string; url: string }>;
}> {
  if (!isGeminiConfigured()) {
    return { summary: null, links: [] };
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY!.trim() });
    const typeLabel =
      opportunityType === "internship"
        ? "internships"
        : opportunityType === "campus_get"
          ? "graduate engineer trainee / campus openings"
          : opportunityType === "full_time"
            ? "entry-level full-time engineer roles"
            : "internships and entry-level engineering openings";

    const prompt = `Search the web for active companies currently hiring for "${query}" (${typeLabel}) relevant to ${branchName} students${
      location ? ` in or near ${location}` : ""
    }.
Provide a concise bulleted summary of up to 5 real companies/programs currently offering openings or active career pages found in search results, noting typical role titles and where to apply. Do NOT fabricate deadlines or URLs.`;

    const response = await ai.models.generateContent({
      model: GEMINI_COACH_MODEL,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        temperature: 0.2,
      },
    });

    const summary = response.text?.trim() || null;
    const rawChunks =
      response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];

    const seenUrls = new Set<string>();
    const links: Array<{ title: string; url: string }> = [];
    for (const chunk of rawChunks) {
      const web = chunk.web;
      const uri = typeof web?.uri === "string" ? web.uri.trim() : "";
      const title = typeof web?.title === "string" ? web.title.trim() : "";
      if (!uri || !uri.startsWith("http") || seenUrls.has(uri)) continue;
      seenUrls.add(uri);
      links.push({
        title: title || new URL(uri).hostname,
        url: uri,
      });
      if (links.length >= 8) break;
    }

    return { summary, links };
  } catch {
    return { summary: null, links: [] };
  }
}

/**
 * Searches public job/internship APIs, Google-grounded Gemini company discovery,
 * and branch-curated career portals for engineering internships and openings.
 */
export async function searchInternshipsAndJobs(params: {
  query?: string;
  branchId: string;
  opportunityType?: OpportunityTypeFilter;
  location?: string;
}): Promise<OpportunitySearchResult> {
  const branch = resolveBranch(params.branchId);
  const opportunityType: OpportunityTypeFilter = params.opportunityType ?? "all";
  const location = params.location?.trim() || "India / Remote";
  const cleanQuery =
    params.query?.trim() ||
    branch.targetRoles[0] ||
    branch.shortName ||
    "Software Engineer";

  const [remotiveRes, arbeitnowRes, geminiRes] = await Promise.allSettled([
    fetchRemotiveJobs(cleanQuery, opportunityType),
    fetchArbeitnowJobs(cleanQuery, opportunityType, location),
    fetchGeminiGroundedSearch(cleanQuery, branch.name, opportunityType, location),
  ]);

  const remotiveJobs =
    remotiveRes.status === "fulfilled" ? remotiveRes.value : [];
  const arbeitnowJobs =
    arbeitnowRes.status === "fulfilled" ? arbeitnowRes.value : [];
  const geminiGrounded =
    geminiRes.status === "fulfilled"
      ? geminiRes.value
      : { summary: null, links: [] };

  const combinedLive = [...remotiveJobs, ...arbeitnowJobs];
  const prioritizedLive =
    opportunityType === "internship"
      ? [
          ...combinedLive.filter((j) => j.type === "Internship"),
          ...combinedLive.filter((j) => j.type !== "Internship"),
        ]
      : combinedLive;

  const branchCompanies = getBranchTargetCompanies(branch.id);
  const qLower = cleanQuery.toLowerCase();
  const matchedCurated = branchCompanies.filter(
    (c) =>
      c.name.toLowerCase().includes(qLower) ||
      c.sector.toLowerCase().includes(qLower) ||
      c.typicalRoles.some((r) => r.toLowerCase().includes(qLower))
  );

  const sourcesChecked: string[] = [
    "Remotive Live Feed",
    "Arbeitnow Job Board",
    "Portal Direct Launchers",
  ];
  if (geminiGrounded.summary || geminiGrounded.links.length > 0) {
    sourcesChecked.push("Google Search Grounding (Gemini)");
  }

  return {
    query: cleanQuery,
    branchId: branch.id,
    branchCode: branch.code,
    opportunityType,
    location,
    liveOpenings: prioritizedLive.slice(0, 14),
    webInsightsSummary: geminiGrounded.summary,
    groundedWebLinks: geminiGrounded.links,
    portalLinks: buildPortalLinks(cleanQuery, opportunityType, location),
    targetCompanies: matchedCurated.length > 0 ? matchedCurated : branchCompanies,
    sourcesChecked,
  };
}
