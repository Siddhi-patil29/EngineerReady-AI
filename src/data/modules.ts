export type ModuleStatus = "live" | "planned";

export interface PlatformModule {
  slug: string;
  id: number;
  title: string;
  shortTitle: string;
  category: "Communication" | "Technical Prep" | "Career Strategy" | "Intelligence";
  description: string;
  highlights: string[];
  phaseLabel: string;
  status: ModuleStatus;
  iconName:
    | "Mic"
    | "Video"
    | "FileText"
    | "ClipboardCheck"
    | "Map"
    | "Briefcase"
    | "BarChart3"
    | "Compass";
}

export const PLATFORM_MODULES: PlatformModule[] = [
  {
    slug: "communication-coach",
    id: 1,
    title: "AI Communication Coach",
    shortTitle: "Communication Coach",
    category: "Communication",
    description:
      "Refine technical articulation, executive clarity, filler-word control, and structured engineering explanations.",
    highlights: [
      "Structured STAR & technical explanation drills",
      "Clarity, pacing, and tone diagnostics",
      "Branch-specific project pitch practice",
    ],
    phaseLabel: "Phase 2 • Live",
    status: "live",
    iconName: "Mic",
  },
  {
    slug: "mock-interview",
    id: 2,
    title: "AI Mock Interview",
    shortTitle: "Mock Interview",
    category: "Technical Prep",
    description:
      "Simulated technical, HR, and core-engineering interviews calibrated to your branch and target job role.",
    highlights: [
      "Branch-aware technical & behavioral rounds",
      "Adaptive follow-up probing on answers",
      "Rubric-based feedback & improvement notes",
    ],
    phaseLabel: "Phase 3 • Live",
    status: "live",
    iconName: "Video",
  },
  {
    slug: "resume-builder",
    id: 3,
    title: "AI Resume and CV Builder",
    shortTitle: "Resume & CV Builder",
    category: "Career Strategy",
    description:
      "ATS-verified engineering resumes highlighting projects, lab work, CAD/code impact, and quantified outcomes.",
    highlights: [
      "Engineering-focused ATS formatting & scoring",
      "Impact bullet refinement for projects & internships",
      "Role-tailored CV versioning",
    ],
    phaseLabel: "Phase 4 • Live",
    status: "live",
    iconName: "FileText",
  },
  {
    slug: "mock-tests",
    id: 4,
    title: "Engineering Mock Tests",
    shortTitle: "Mock Tests",
    category: "Technical Prep",
    description:
      "Timed aptitude, core branch fundamentals, and placement assessment banks with granular topic diagnostics.",
    highlights: [
      "Quantitative, logical & verbal placement prep",
      "Branch core subject assessments (CSE to Civil)",
      "Accuracy vs. speed breakdown per topic",
    ],
    phaseLabel: "Phase 5 • Live",
    status: "live",
    iconName: "ClipboardCheck",
  },
  {
    slug: "career-roadmap",
    id: 5,
    title: "Career Roadmap",
    shortTitle: "Career Roadmap",
    category: "Career Strategy",
    description:
      "Semester-by-semester preparation milestones mapping core skills, certifications, and project portfolios.",
    highlights: [
      "Branch & graduation-year milestone planning",
      "Weekly study & project execution targets",
      "Skill-gap checklist synced to target roles",
    ],
    phaseLabel: "Phase 6 • Live",
    status: "live",
    iconName: "Map",
  },
  {
    slug: "placement-prep",
    id: 6,
    title: "Job and Placement Preparation",
    shortTitle: "Placement Prep",
    category: "Career Strategy",
    description:
      "Company-pattern playbooks, application readiness checklists, and core-plus-software hiring tracks.",
    highlights: [
      "Campus & off-campus drive readiness kits",
      "Role competency checklists & prep sprints",
      "Application & interview pipeline tracker",
    ],
    phaseLabel: "Phase 7 • Live",
    status: "live",
    iconName: "Briefcase",
  },
  {
    slug: "analytics",
    id: 7,
    title: "Performance Analytics",
    shortTitle: "Analytics",
    category: "Intelligence",
    description:
      "Unified readiness telemetry across communication, mock interviews, test scores, and skill mastery.",
    highlights: [
      "Composite Engineering Readiness Index",
      "Topic-level mastery & weak-area trends",
      "Cohort & target-role benchmark views",
    ],
    phaseLabel: "Phase 8 • Live",
    status: "live",
    iconName: "BarChart3",
  },
  {
    slug: "career-mentor",
    id: 8,
    title: "AI Career Mentor",
    shortTitle: "AI Career Mentor",
    category: "Intelligence",
    description:
      "Always-available engineering guidance on electives, internships, higher studies vs. industry, and career pivots.",
    highlights: [
      "Context-aware guidance tied to your branch",
      "Project ideation & portfolio review prompts",
      "Internship & job offer decision frameworks",
    ],
    phaseLabel: "Phase 9 • Live",
    status: "live",
    iconName: "Compass",
  },
];

export function getModuleBySlug(slug: string): PlatformModule | undefined {
  return PLATFORM_MODULES.find((item) => item.slug === slug);
}
