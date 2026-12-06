import assert from "node:assert/strict";
import test from "node:test";
import { ENGINEERING_BRANCHES, resolveBranch } from "../data/branches.ts";
import { MODULE_STATUS_LABELS, PLATFORM_MODULES } from "../data/modules.ts";
import {
  clampScore,
  countWordsAndFillers,
  isTransientGeminiError,
  normalizeList,
} from "../lib/gemini/client.ts";
import {
  buildResumePdfBlob,
  compareResumeToJobDescription,
} from "../lib/resume/export-pdf.ts";

test("resolveBranch resolves preset aliases and custom engineering disciplines", () => {
  assert.equal(resolveBranch("cse").code, "CSE");
  assert.equal(resolveBranch("cse-it").code, "CSE");
  assert.equal(resolveBranch("mech").code, "MECH");
  assert.equal(resolveBranch("ece").id, "entc");

  const custom = resolveBranch("Marine & Naval Engineering");
  assert.equal(custom.name, "Marine & Naval Engineering");
  assert.ok(custom.coreSubjects.length >= 4);
  assert.ok(custom.targetRoles.length >= 4);
  assert.ok(ENGINEERING_BRANCHES.length >= 10);
});

test("PLATFORM_MODULES exposes 8 valid modules with honest status labels", () => {
  assert.equal(PLATFORM_MODULES.length, 8);
  for (const mod of PLATFORM_MODULES) {
    assert.ok(MODULE_STATUS_LABELS[mod.status]);
    assert.ok(mod.slug.length > 0);
  }
});

test("countWordsAndFillers detects spoken filler patterns accurately", () => {
  const sample =
    "Um we basically built a REST API using Node.js and, like, reduced p95 latency by 35 percent.";
  const metrics = countWordsAndFillers(sample);
  assert.equal(metrics.wordCount, 17);
  assert.equal(metrics.fillerWordCount, 3);
});

test("clampScore and normalizeList sanitize bounds and empty items", () => {
  assert.equal(clampScore(140), 100);
  assert.equal(clampScore(-12), 0);
  assert.equal(clampScore(83.6), 84);
  assert.equal(clampScore("not-a-number"), 0);

  assert.deepEqual(normalizeList(["  One ", "", "Two"], "Fallback"), [
    "One",
    "Two",
  ]);
  assert.deepEqual(normalizeList([], "Fallback"), ["Fallback"]);
});

test("isTransientGeminiError detects 503/429 spikes without catching validation errors", () => {
  assert.equal(isTransientGeminiError({ status: 503, message: "UNAVAILABLE" }), true);
  assert.equal(
    isTransientGeminiError(new Error("This model is currently experiencing high demand.")),
    true
  );
  assert.equal(isTransientGeminiError(new Error("Invalid JSON schema")), false);
});

test("compareResumeToJobDescription matches technical keywords and flags gaps", () => {
  const resumeText =
    "Built TypeScript React microservices on PostgreSQL with Docker and CI/CD pipelines.";
  const jdText =
    "Seeking Backend Engineer with TypeScript, PostgreSQL, Docker, Kubernetes, GraphQL, and Redis skills.";

  const comparison = compareResumeToJobDescription(resumeText, jdText);
  assert.ok(comparison);
  assert.ok(comparison.matchedKeywords.some((k) => k.toLowerCase() === "typescript"));
  assert.ok(comparison.matchedKeywords.some((k) => k.toLowerCase() === "postgresql"));
  assert.ok(comparison.missingKeywords.some((k) => k.toLowerCase() === "kubernetes"));
  assert.ok(comparison.matchPercentage > 0 && comparison.matchPercentage < 100);
});

test("buildResumePdfBlob generates valid binary PDF 1.4 output with ASCII escaping", async () => {
  const blob = buildResumePdfBlob({
    title: "SDE Resume",
    targetRole: "Backend Engineer",
    contactInfo: {
      fullName: "Aarav Kulkarni",
      email: "aarav@example.com",
      phone: "+91 9876543210",
      location: "Pune, IN",
      linkedin: "linkedin.com/in/aarav",
      githubOrPortfolio: "github.com/aarav",
      portfolioUrl: "",
    },
    summary: "Built scalable services (99.9% uptime) — handling 5k req/s.",
    education: [
      {
        institution: "COEP Technological University",
        degree: "B.Tech",
        branch: "Computer Engineering",
        graduationYear: "2026",
        cgpa: "8.8 CGPA",
      },
    ],
    skills: [{ category: "Languages", items: "TypeScript, Go, SQL" }],
    projects: [
      {
        title: "Distributed Telemetry Router",
        techOrTools: "Go, Kafka, PostgreSQL",
        duration: "2025",
        link: "https://github.com/aarav/telemetry",
        bullets: ["Processed 12,000 events/sec with bounded memory"],
      },
    ],
    experience: [],
    achievements: ["GATE CS Top 5%"],
  });

  assert.equal(blob.type, "application/pdf");
  const text = await blob.text();
  assert.ok(text.startsWith("%PDF-1.4\n"));
  assert.ok(text.includes("xref\n"));
  assert.ok(text.endsWith("%%EOF"));
  assert.ok(text.includes("Aarav Kulkarni"));
  assert.ok(text.includes("\\(99.9% uptime\\)"));
});
