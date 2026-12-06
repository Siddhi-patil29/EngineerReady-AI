export interface CommunicationPrompt {
  id: string;
  category:
    | "project_pitch"
    | "technical_explanation"
    | "behavioral_star"
    | "system_tradeoff";
  categoryLabel: string;
  title: string;
  question: string;
  targetSeconds: number;
  branches: string[]; // "all" or specific branch IDs from ENGINEERING_BRANCHES
  evaluationFocus: string;
}

export const COMMUNICATION_PROMPTS: CommunicationPrompt[] = [
  // Cross-branch & Core Engineering Prompts
  {
    id: "capstone-60s-pitch",
    category: "project_pitch",
    categoryLabel: "Project Pitch",
    title: "60-Second Engineering Capstone Pitch",
    question:
      "Walk me through your most impactful engineering project in under 60 seconds: what problem existed, what technical approach you built, and what measurable result you achieved.",
    targetSeconds: 60,
    branches: ["all"],
    evaluationFocus:
      "Concise problem framing, ownership clarity, and quantified outcomes.",
  },
  {
    id: "star-debugging-failure",
    category: "behavioral_star",
    categoryLabel: "STAR Behavioral",
    title: "Resolving a Critical Technical Failure",
    question:
      "Tell me about a time a system, circuit, prototype, or codebase broke close to a deadline. How did you isolate the root cause and communicate the fix to your team?",
    targetSeconds: 90,
    branches: ["all"],
    evaluationFocus:
      "STAR structure (Situation, Task, Action, Result) and calm root-cause reasoning.",
  },
  {
    id: "star-conflict-tradeoff",
    category: "behavioral_star",
    categoryLabel: "STAR Behavioral",
    title: "Disagreeing on a Technical Decision",
    question:
      "Describe a situation where you disagreed with a teammate or mentor about an engineering design choice. How did you use data or testing to resolve it?",
    targetSeconds: 90,
    branches: ["all"],
    evaluationFocus:
      "Evidence-backed persuasion and collaborative engineering maturity.",
  },

  // CSE / IT & AI-DS
  {
    id: "cse-db-scaling",
    category: "system_tradeoff",
    categoryLabel: "System Tradeoff",
    title: "SQL vs. NoSQL & Indexing Tradeoffs",
    question:
      "How would you explain to both a backend lead and a product manager why you chose relational PostgreSQL with indexing over a NoSQL store for a student placement portal?",
    targetSeconds: 75,
    branches: ["cse", "it", "ai-ds"],
    evaluationFocus:
      "Translating ACID/indexing tradeoffs clearly without jargon overload.",
  },
  {
    id: "it-api-security",
    category: "technical_explanation",
    categoryLabel: "Technical Explanation",
    title: "Zero-Trust API & Session Architecture",
    question:
      "Explain to a non-security stakeholder how JWT validation, role-based access control, and rate limiting protect a cloud web platform from unauthorized access.",
    targetSeconds: 75,
    branches: ["it", "cse"],
    evaluationFocus:
      "Clear threat-to-defense explanation and enterprise web fluency.",
  },
  {
    id: "ai-model-eval",
    category: "technical_explanation",
    categoryLabel: "Technical Explanation",
    title: "Precision, Recall & Production Drift",
    question:
      "Explain why high training accuracy alone can fail in production, and how you decide between optimizing precision versus recall for an applied ML problem.",
    targetSeconds: 75,
    branches: ["ai-ds", "cse"],
    evaluationFocus:
      "Statistical precision paired with real-world cost-of-error framing.",
  },

  // ENTC & EE
  {
    id: "entc-protocol-choice",
    category: "system_tradeoff",
    categoryLabel: "System Tradeoff",
    title: "SPI vs. I2C vs. UART Architecture Choice",
    question:
      "In an embedded sensor node project, explain why you selected SPI, I2C, or UART for peripheral communication and what timing or wiring constraints drove that decision.",
    targetSeconds: 75,
    branches: ["entc", "ee", "instrumentation", "automation-robotics"],
    evaluationFocus:
      "Hardware constraint reasoning (clocking, pin budget, noise margin).",
  },
  {
    id: "ee-power-efficiency",
    category: "technical_explanation",
    categoryLabel: "Technical Explanation",
    title: "Converter Losses & Thermal Margin",
    question:
      "Explain the primary sources of switching and conduction losses in a DC-DC converter or motor drive, and how you justify component derating to a hardware lead.",
    targetSeconds: 75,
    branches: ["ee", "entc"],
    evaluationFocus:
      "Structured cause-and-effect explanation and safety margin justification.",
  },

  // Instrumentation & Control + Automation & Robotics
  {
    id: "ice-pid-calibration",
    category: "technical_explanation",
    categoryLabel: "Technical Explanation",
    title: "PID Loop Tuning & 4–20 mA Noise Rejection",
    question:
      "Explain how you tune a PID loop experiencing overshoot in an industrial plant and why 4–20 mA current loops remain standard over voltage signals for long sensor runs.",
    targetSeconds: 75,
    branches: ["instrumentation", "automation-robotics", "ee"],
    evaluationFocus:
      "Clarity on proportional/integral/derivative tradeoffs and signal integrity.",
  },
  {
    id: "robotics-sensor-fusion",
    category: "system_tradeoff",
    categoryLabel: "System Tradeoff",
    title: "ROS2 Latency & Multi-Sensor Fusion",
    question:
      "Explain how you fuse LiDAR, IMU, and wheel encoder odometry in an autonomous mobile robot and handle sensor dropout safely without halting production flow.",
    targetSeconds: 75,
    branches: ["automation-robotics", "instrumentation", "me"],
    evaluationFocus:
      "Real-time deterministic control tradeoffs and fail-safe clarity.",
  },

  // Mechanical
  {
    id: "me-material-tolerance",
    category: "system_tradeoff",
    categoryLabel: "System Tradeoff",
    title: "Material Selection & Tolerance Stack-Up",
    question:
      "Explain how you balanced strength-to-weight ratio, machinability, and tolerance stack-up when selecting materials and fits for a mechanical assembly.",
    targetSeconds: 75,
    branches: ["me", "automation-robotics"],
    evaluationFocus:
      "Connecting GD&T tolerances directly to manufacturing cost and reliability.",
  },

  // Civil
  {
    id: "ce-load-path-safety",
    category: "technical_explanation",
    categoryLabel: "Technical Explanation",
    title: "Load Path & Code Compliance Defense",
    question:
      "Walk a client or senior structural engineer through how lateral and gravity loads transfer through a multi-story frame, and why serviceability checks matter alongside ultimate strength.",
    targetSeconds: 75,
    branches: ["ce"],
    evaluationFocus:
      "Clear structural reasoning and stakeholder-ready safety communication.",
  },

  // Chemical
  {
    id: "che-process-upset",
    category: "technical_explanation",
    categoryLabel: "Technical Explanation",
    title: "Process Upset & HAZOP Communication",
    question:
      "Explain how you would diagnose a sudden temperature excursion in a continuous reactor and communicate immediate containment and safety steps to plant operations.",
    targetSeconds: 75,
    branches: ["che", "instrumentation"],
    evaluationFocus:
      "Prioritized safety logic, heat/mass balance clarity, and decisive tone.",
  },
];

export function getPromptsForBranch(branchId: string): CommunicationPrompt[] {
  const normalized =
    branchId === "cse-it" ? "cse" : branchId === "ece" ? "entc" : branchId;
  return COMMUNICATION_PROMPTS.filter(
    (prompt) =>
      prompt.branches.includes("all") || prompt.branches.includes(normalized)
  );
}
