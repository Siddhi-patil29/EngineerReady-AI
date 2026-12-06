import type {
  ResumeExperienceItem,
  ResumeProjectItem,
  ResumeSkillGroup,
} from "@/lib/gemini/resume";

export interface SavedResumeSummary {
  id: string;
  title: string;
  engineering_branch: string;
  target_role: string;
  summary: string;
  skills: ResumeSkillGroup[];
  projects: ResumeProjectItem[];
  experience: ResumeExperienceItem[];
}

/**
 * Formats a student's saved resume into a concise text digest for Gemini prompts.
 */
export function formatResumeContextForAI(resume: SavedResumeSummary): string {
  const skillsText = Array.isArray(resume.skills)
    ? resume.skills
        .filter((s) => s?.items?.trim())
        .map((s) => `${s.category || "Skills"}: ${s.items}`)
        .join(" | ")
    : "";

  const projectsText = Array.isArray(resume.projects)
    ? resume.projects
        .filter((p) => p?.title?.trim())
        .slice(0, 4)
        .map(
          (p) =>
            `* Project "${p.title}" (${p.techOrTools || "Engineering tools"}): ${
              Array.isArray(p.bullets)
                ? p.bullets.filter(Boolean).slice(0, 3).join("; ")
                : ""
            }`
        )
        .join("\n")
    : "";

  const expText = Array.isArray(resume.experience)
    ? resume.experience
        .filter((e) => e?.organization?.trim() || e?.role?.trim())
        .slice(0, 3)
        .map(
          (e) =>
            `* ${e.role || "Intern"} at ${e.organization} (${e.duration || ""}): ${
              Array.isArray(e.bullets)
                ? e.bullets.filter(Boolean).slice(0, 2).join("; ")
                : ""
            }`
        )
        .join("\n")
    : "";

  return [
    `Resume Title: ${resume.title} | Target Role: ${resume.target_role}`,
    resume.summary?.trim() ? `Summary: ${resume.summary.trim()}` : "",
    skillsText ? `Skills: ${skillsText}` : "",
    projectsText ? `Projects:\n${projectsText}` : "",
    expText ? `Experience:\n${expText}` : "",
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, 2600);
}
