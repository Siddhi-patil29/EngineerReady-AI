import { resolveBranch } from "@/data/branches";

export type ReadinessTier =
  | "Foundation"
  | "Developing"
  | "Competitive"
  | "Placement Ready";

export type PillarKey =
  | "technical"
  | "communication"
  | "resume"
  | "aptitude"
  | "execution";

export interface PillarMetric {
  key: PillarKey;
  label: string;
  shortLabel: string;
  score: number;
  benchmarkTarget: number;
  weightPercent: number;
  evidenceCount: number;
  detail: string;
  href: string;
  moduleLabel: string;
}

export interface TopicMasteryStat {
  topic: string;
  correct: number;
  total: number;
  accuracy: number;
  attempts: number;
}

export interface TrajectoryPoint {
  id: string;
  dateIso: string;
  label: string;
  kind: "communication" | "interview" | "test" | "resume" | "roadmap";
  title: string;
  score: number;
}

export interface FunnelStageCount {
  stage: string;
  label: string;
  count: number;
}

export interface AnalyticsTelemetry {
  branchId: string;
  branchName: string;
  branchCode: string;
  targetRole: string;
  readinessIndex: number;
  readinessTier: ReadinessTier;
  evaluatedAverage: number | null;
  totalEvidenceCount: number;
  sessionsLast30Days: number;
  counts: {
    communication: number;
    interviewsCompleted: number;
    interviewsTotal: number;
    resumesScored: number;
    resumesTotal: number;
    testsCompleted: number;
    roadmapsTotal: number;
    playbooksTotal: number;
    applicationsTotal: number;
    offersCount: number;
  };
  communicationDiagnostics: {
    avgClarity: number;
    avgStructure: number;
    avgTechnicalPrecision: number;
    avgWordsPerResponse: number;
    avgFillersPerResponse: number;
  };
  interviewDiagnostics: {
    avgTechnical: number;
    avgProblemSolving: number;
    avgCommunication: number;
    latestHireReadiness: string | null;
  };
  resumeDiagnostics: {
    bestAtsScore: number | null;
    latestAtsScore: number | null;
    unscoredCount: number;
  };
  testDiagnostics: {
    avgScore: number;
    bestScore: number | null;
    avgSecondsPerQuestion: number | null;
    strongTopics: TopicMasteryStat[];
    weakTopics: TopicMasteryStat[];
    allTopics: TopicMasteryStat[];
  };
  pillars: PillarMetric[];
  trajectory: TrajectoryPoint[];
  funnel: FunnelStageCount[];
}

export interface AnalyticsRawData {
  branchId: string;
  targetRole?: string | null;
  communicationSessions: Array<{
    id: string;
    prompt_title: string;
    word_count: number;
    filler_word_count: number;
    clarity_score: number;
    structure_score: number;
    technical_precision_score: number;
    overall_score: number;
    created_at: string;
  }>;
  mockInterviews: Array<{
    id: string;
    target_role: string;
    status: string;
    technical_score: number | null;
    problem_solving_score: number | null;
    communication_score: number | null;
    overall_score: number | null;
    hire_readiness: string | null;
    created_at: string;
  }>;
  resumes: Array<{
    id: string;
    title: string;
    ats_score: number | null;
    updated_at: string;
  }>;
  mockTestAttempts: Array<{
    id: string;
    title: string;
    test_category: string;
    status: string;
    question_count: number;
    score_percentage: number | null;
    time_spent_seconds: number | null;
    topic_breakdown: unknown;
    created_at: string;
  }>;
  careerRoadmaps: Array<{
    id: string;
    title: string;
    completion_percentage: number;
    updated_at: string;
  }>;
  placementApplications: Array<{
    id: string;
    stage: string;
    updated_at: string;
  }>;
  placementPlaybooks: Array<{
    id: string;
    completion_percentage: number;
    updated_at: string;
  }>;
}

const SOFTWARE_BRANCH_IDS = new Set(["cse", "it", "cse-it", "ai-ds"]);

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return Math.round(values.reduce((acc, v) => acc + v, 0) / values.length);
}

function meanFloat(values: number[]): number {
  if (values.length === 0) return 0;
  return Math.round((values.reduce((acc, v) => acc + v, 0) / values.length) * 10) / 10;
}

function classifyReadinessTier(score: number): ReadinessTier {
  if (score >= 80) return "Placement Ready";
  if (score >= 60) return "Competitive";
  if (score >= 35) return "Developing";
  return "Foundation";
}

function getBenchmarkTargets(branchId: string): Record<PillarKey, number> {
  if (SOFTWARE_BRANCH_IDS.has(branchId)) {
    return {
      technical: 88,
      communication: 80,
      resume: 85,
      aptitude: 82,
      execution: 78,
    };
  }

  return {
    technical: 86,
    communication: 78,
    resume: 82,
    aptitude: 80,
    execution: 84,
  };
}

/**
 * Aggregates live student records across all six operational modules into a
 * Composite Engineering Readiness Index, pillar benchmarks, topic mastery, and funnel stats.
 */
export function computeAnalyticsTelemetry(
  raw: AnalyticsRawData
): AnalyticsTelemetry {
  const branch = resolveBranch(raw.branchId);
  const targetRole =
    raw.targetRole && raw.targetRole.trim()
      ? raw.targetRole.trim()
      : branch.targetRoles[0] ?? "Graduate Engineer";

  const benchmarks = getBenchmarkTargets(branch.id);
  const cutoffMs = Date.now() - 30 * 24 * 60 * 60 * 1000;

  const comm = raw.communicationSessions ?? [];
  const interviews = raw.mockInterviews ?? [];
  const completedInterviews = interviews.filter(
    (item) => item.status === "completed" && typeof item.overall_score === "number"
  );
  const resumes = raw.resumes ?? [];
  const scoredResumes = resumes.filter(
    (item) => typeof item.ats_score === "number"
  );
  const tests = raw.mockTestAttempts ?? [];
  const completedTests = tests.filter(
    (item) =>
      item.status === "completed" && typeof item.score_percentage === "number"
  );
  const roadmaps = raw.careerRoadmaps ?? [];
  const playbooks = raw.placementPlaybooks ?? [];
  const applications = raw.placementApplications ?? [];

  // Communication diagnostics
  const commAvg = mean(comm.map((c) => c.overall_score));
  const avgClarity = mean(comm.map((c) => c.clarity_score));
  const avgStructure = mean(comm.map((c) => c.structure_score));
  const avgTechnicalPrecision = mean(
    comm.map((c) => c.technical_precision_score)
  );
  const avgWordsPerResponse = mean(comm.map((c) => c.word_count));
  const avgFillersPerResponse = meanFloat(
    comm.map((c) => c.filler_word_count)
  );

  // Interview diagnostics
  const interviewOverallValues = completedInterviews.map(
    (i) => i.overall_score ?? 0
  );
  const interviewTechValues = completedInterviews
    .map((i) => i.technical_score)
    .filter((v): v is number => typeof v === "number");
  const interviewPsValues = completedInterviews
    .map((i) => i.problem_solving_score)
    .filter((v): v is number => typeof v === "number");
  const interviewCommValues = completedInterviews
    .map((i) => i.communication_score)
    .filter((v): v is number => typeof v === "number");

  const avgIntOverall = mean(interviewOverallValues);
  const avgIntTechnical = mean(interviewTechValues);
  const avgIntPs = mean(interviewPsValues);
  const avgIntComm = mean(interviewCommValues);
  const latestHireReadiness =
    completedInterviews.find((i) => Boolean(i.hire_readiness))?.hire_readiness ??
    null;

  // Resume diagnostics
  const resumeScores = scoredResumes.map((r) => r.ats_score ?? 0);
  const bestAtsScore =
    resumeScores.length > 0 ? Math.max(...resumeScores) : null;
  const latestAtsScore =
    resumeScores.length > 0 ? resumeScores[0] : null;
  const resumeAvg = mean(resumeScores);

  // Mock test diagnostics & topic mastery heatmap
  const testScores = completedTests.map((t) => t.score_percentage ?? 0);
  const testAvg = mean(testScores);
  const bestTestScore = testScores.length > 0 ? Math.max(...testScores) : null;

  const timedQuestionsTotal = completedTests.reduce(
    (acc, t) =>
      typeof t.time_spent_seconds === "number" && t.question_count > 0
        ? acc + t.question_count
        : acc,
    0
  );
  const timedSecondsTotal = completedTests.reduce(
    (acc, t) =>
      typeof t.time_spent_seconds === "number" && t.question_count > 0
        ? acc + t.time_spent_seconds
        : acc,
    0
  );
  const avgSecondsPerQuestion =
    timedQuestionsTotal > 0
      ? Math.round(timedSecondsTotal / timedQuestionsTotal)
      : null;

  const coreTestScores = completedTests
    .filter(
      (t) =>
        t.test_category === "core_subjects" ||
        t.test_category === "full_placement"
    )
    .map((t) => t.score_percentage ?? 0);

  const topicMap = new Map<
    string,
    { correct: number; total: number; attempts: number }
  >();
  for (const attempt of completedTests) {
    if (!Array.isArray(attempt.topic_breakdown)) continue;
    for (const rawTopic of attempt.topic_breakdown) {
      if (!rawTopic || typeof rawTopic !== "object") continue;
      const item = rawTopic as Record<string, unknown>;
      const topicName =
        typeof item.topic === "string" ? item.topic.trim() : "";
      const correct = Number(item.correct ?? 0);
      const total = Number(item.total ?? 0);
      if (!topicName || !Number.isFinite(total) || total <= 0) continue;
      const existing = topicMap.get(topicName) ?? {
        correct: 0,
        total: 0,
        attempts: 0,
      };
      existing.correct += Math.max(0, Math.round(correct));
      existing.total += Math.round(total);
      existing.attempts += 1;
      topicMap.set(topicName, existing);
    }
  }

  const allTopics: TopicMasteryStat[] = Array.from(topicMap.entries())
    .map(([topic, stat]) => ({
      topic,
      correct: stat.correct,
      total: stat.total,
      accuracy:
        stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0,
      attempts: stat.attempts,
    }))
    .sort((a, b) => b.accuracy - a.accuracy || b.total - a.total);

  const strongTopics = allTopics.filter((t) => t.accuracy >= 70).slice(0, 5);
  const weakTopics = [...allTopics]
    .sort((a, b) => a.accuracy - b.accuracy || b.total - a.total)
    .filter((t) => t.accuracy < 75)
    .slice(0, 5);

  // Pillar scores (0-100)
  // 1. Technical & Core Domain: interview technical/PS + core/full tests
  const techInputs = [
    ...interviewTechValues,
    ...interviewPsValues,
    ...coreTestScores,
  ];
  const technicalScore =
    techInputs.length > 0 ? mean(techInputs) : avgIntOverall;
  const technicalEvidence =
    completedInterviews.length + coreTestScores.length;

  // 2. Communication & Articulation: Coach overall + Interview communication
  const commInputs = [...comm.map((c) => c.overall_score), ...interviewCommValues];
  const communicationScore = mean(commInputs);
  const communicationEvidence = comm.length + interviewCommValues.length;

  // 3. Resume & ATS Impact: weighted mix of best + latest ATS
  const resumeScore =
    bestAtsScore !== null && latestAtsScore !== null
      ? Math.round(bestAtsScore * 0.4 + latestAtsScore * 0.6)
      : resumeAvg;
  const resumeEvidence = scoredResumes.length;

  // 4. Aptitude & Timed Speed: Completed mock tests overall
  const aptitudeScore = testAvg;
  const aptitudeEvidence = completedTests.length;

  // 5. Execution & Drive Readiness: Roadmap completion + Playbook completion + active pipeline bonus
  const roadmapScores = roadmaps.map((r) => r.completion_percentage);
  const playbookScores = playbooks.map((p) => p.completion_percentage);
  const executionInputs = [...roadmapScores, ...playbookScores];
  let executionScore = mean(executionInputs);
  if (applications.length > 0 && executionInputs.length === 0) {
    executionScore = Math.min(60, 20 + applications.length * 10);
  } else if (applications.length > 0 && executionScore > 0) {
    executionScore = Math.min(100, executionScore + Math.min(10, applications.length * 2));
  }
  const executionEvidence =
    roadmaps.length + playbooks.length + applications.length;

  const pillars: PillarMetric[] = [
    {
      key: "technical",
      label: "Technical & Core Mastery",
      shortLabel: "Technical",
      score: technicalScore,
      benchmarkTarget: benchmarks.technical,
      weightPercent: 30,
      evidenceCount: technicalEvidence,
      detail:
        technicalEvidence > 0
          ? `${completedInterviews.length} interview(s), ${coreTestScores.length} core/full test(s)`
          : "Complete a Mock Interview or Core Mock Test to calibrate",
      href: "/dashboard/mock-interview",
      moduleLabel: "Mock Interview",
    },
    {
      key: "communication",
      label: "Communication & Articulation",
      shortLabel: "Communication",
      score: communicationScore,
      benchmarkTarget: benchmarks.communication,
      weightPercent: 20,
      evidenceCount: communicationEvidence,
      detail:
        communicationEvidence > 0
          ? `Coach avg ${commAvg}% • Avg ${avgFillersPerResponse} fillers/drill`
          : "Record a Communication Coach pitch or Mock Interview",
      href: "/dashboard/communication-coach",
      moduleLabel: "Communication Coach",
    },
    {
      key: "resume",
      label: "Resume & ATS Readiness",
      shortLabel: "ATS Resume",
      score: resumeScore,
      benchmarkTarget: benchmarks.resume,
      weightPercent: 20,
      evidenceCount: resumeEvidence,
      detail:
        bestAtsScore !== null
          ? `Best ATS ${bestAtsScore}% across ${scoredResumes.length} scored CV(s)`
          : resumes.length > 0
            ? `${resumes.length} draft resume(s) awaiting ATS scoring`
            : "Build or upload a CV for ATS verification",
      href: "/dashboard/resume-builder",
      moduleLabel: "Resume Builder",
    },
    {
      key: "aptitude",
      label: "Aptitude & Exam Speed",
      shortLabel: "Mock Tests",
      score: aptitudeScore,
      benchmarkTarget: benchmarks.aptitude,
      weightPercent: 15,
      evidenceCount: aptitudeEvidence,
      detail:
        completedTests.length > 0
          ? `${completedTests.length} test(s) • Best ${bestTestScore ?? testAvg}%`
          : "Take a timed Quantitative, Logical, or Core Mock Test",
      href: "/dashboard/mock-tests",
      moduleLabel: "Mock Tests",
    },
    {
      key: "execution",
      label: "Execution & Drive Pipeline",
      shortLabel: "Execution",
      score: executionScore,
      benchmarkTarget: benchmarks.execution,
      weightPercent: 15,
      evidenceCount: executionEvidence,
      detail:
        executionEvidence > 0
          ? `${roadmaps.length} roadmap(s) • ${playbooks.length} playbook(s) • ${applications.length} application(s)`
          : "Create a Career Roadmap or track drives in Placement Prep",
      href: "/dashboard/placement-prep",
      moduleLabel: "Placement Prep",
    },
  ];

  // Composite Readiness Index = weighted sum across the 5 pillars (0-100)
  const readinessIndex = Math.round(
    pillars.reduce((acc, p) => acc + p.score * (p.weightPercent / 100), 0)
  );
  const readinessTier = classifyReadinessTier(readinessIndex);

  const allScoredItems = [
    ...comm.map((c) => c.overall_score),
    ...interviewOverallValues,
    ...resumeScores,
    ...testScores,
  ];
  const evaluatedAverage =
    allScoredItems.length > 0 ? mean(allScoredItems) : null;

  const totalEvidenceCount =
    comm.length +
    completedInterviews.length +
    scoredResumes.length +
    completedTests.length +
    roadmaps.length +
    playbooks.length +
    applications.length;

  const recentDates = [
    ...comm.map((c) => c.created_at),
    ...interviews.map((i) => i.created_at),
    ...resumes.map((r) => r.updated_at),
    ...tests.map((t) => t.created_at),
    ...roadmaps.map((r) => r.updated_at),
    ...playbooks.map((p) => p.updated_at),
    ...applications.map((a) => a.updated_at),
  ];
  const sessionsLast30Days = recentDates.filter((iso) => {
    const ms = Date.parse(iso);
    return Number.isFinite(ms) && ms >= cutoffMs;
  }).length;

  // Trajectory timeline sorted ascending
  const trajectoryRaw: TrajectoryPoint[] = [
    ...comm.map((c) => ({
      id: `comm-${c.id}`,
      dateIso: c.created_at,
      label: new Date(c.created_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      kind: "communication" as const,
      title: c.prompt_title,
      score: c.overall_score,
    })),
    ...completedInterviews.map((i) => ({
      id: `int-${i.id}`,
      dateIso: i.created_at,
      label: new Date(i.created_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      kind: "interview" as const,
      title: `Mock Interview: ${i.target_role}`,
      score: i.overall_score ?? 0,
    })),
    ...completedTests.map((t) => ({
      id: `test-${t.id}`,
      dateIso: t.created_at,
      label: new Date(t.created_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      kind: "test" as const,
      title: t.title,
      score: t.score_percentage ?? 0,
    })),
    ...scoredResumes.map((r) => ({
      id: `resume-${r.id}`,
      dateIso: r.updated_at,
      label: new Date(r.updated_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      kind: "resume" as const,
      title: `ATS CV: ${r.title}`,
      score: r.ats_score ?? 0,
    })),
    ...roadmaps.map((r) => ({
      id: `roadmap-${r.id}`,
      dateIso: r.updated_at,
      label: new Date(r.updated_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      kind: "roadmap" as const,
      title: `Roadmap: ${r.title}`,
      score: r.completion_percentage,
    })),
  ]
    .sort((a, b) => Date.parse(a.dateIso) - Date.parse(b.dateIso))
    .slice(-30);

  // Funnel stages
  const stageDefinitions: Array<{ stage: string; label: string }> = [
    { stage: "saved", label: "Shortlisted" },
    { stage: "applied", label: "Applied" },
    { stage: "oa_test", label: "OA / Test" },
    { stage: "interviewing", label: "Interviewing" },
    { stage: "offer", label: "Offer" },
    { stage: "rejected", label: "Closed / Rejected" },
  ];

  const funnel: FunnelStageCount[] = stageDefinitions.map((def) => ({
    stage: def.stage,
    label: def.label,
    count: applications.filter((a) => a.stage === def.stage).length,
  }));

  const offersCount =
    funnel.find((f) => f.stage === "offer")?.count ?? 0;

  return {
    branchId: branch.id,
    branchName: branch.name,
    branchCode: branch.code,
    targetRole,
    readinessIndex,
    readinessTier,
    evaluatedAverage,
    totalEvidenceCount,
    sessionsLast30Days,
    counts: {
      communication: comm.length,
      interviewsCompleted: completedInterviews.length,
      interviewsTotal: interviews.length,
      resumesScored: scoredResumes.length,
      resumesTotal: resumes.length,
      testsCompleted: completedTests.length,
      roadmapsTotal: roadmaps.length,
      playbooksTotal: playbooks.length,
      applicationsTotal: applications.length,
      offersCount,
    },
    communicationDiagnostics: {
      avgClarity,
      avgStructure,
      avgTechnicalPrecision,
      avgWordsPerResponse,
      avgFillersPerResponse,
    },
    interviewDiagnostics: {
      avgTechnical: avgIntTechnical,
      avgProblemSolving: avgIntPs,
      avgCommunication: avgIntComm,
      latestHireReadiness,
    },
    resumeDiagnostics: {
      bestAtsScore,
      latestAtsScore,
      unscoredCount: resumes.length - scoredResumes.length,
    },
    testDiagnostics: {
      avgScore: testAvg,
      bestScore: bestTestScore,
      avgSecondsPerQuestion,
      strongTopics,
      weakTopics,
      allTopics,
    },
    pillars,
    trajectory: trajectoryRaw,
    funnel,
  };
}
