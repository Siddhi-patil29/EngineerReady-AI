"use client";

import type {
  ResumeAccentColor,
  ResumeContactInfo,
  ResumeEducationItem,
  ResumeExperienceItem,
  ResumeFontOption,
  ResumeProjectItem,
  ResumeSkillGroup,
  ResumeTemplateId,
} from "@/lib/gemini/resume";

export interface ResumePreviewSheetProps {
  contactInfo: ResumeContactInfo;
  summary: string;
  education: ResumeEducationItem[];
  skills: ResumeSkillGroup[];
  projects: ResumeProjectItem[];
  experience: ResumeExperienceItem[];
  achievementsList: string[];
}

export const RESUME_TEMPLATES: {
  id: ResumeTemplateId;
  name: string;
  subtitle: string;
}[] = [
  {
    id: "classic-ats",
    name: "Classic Harvard ATS",
    subtitle: "Single-column parser-safe layout",
  },
  {
    id: "modern-sidebar",
    name: "Executive Split",
    subtitle: "Accent sidebar with photo & skills",
  },
  {
    id: "minimal-tech",
    name: "Minimal Tech / SDE",
    subtitle: "Top accent bar & pill skill tags",
  },
  {
    id: "executive-serif",
    name: "Academic & Core CV",
    subtitle: "Formal rules & classic hierarchy",
  },
];

export const RESUME_FONTS: {
  id: ResumeFontOption;
  label: string;
  preview: string;
}[] = [
  { id: "jakarta", label: "Plus Jakarta Sans", preview: "Modern Geometric" },
  { id: "inter", label: "Inter", preview: "Clean ATS Standard" },
  { id: "serif", label: "Merriweather", preview: "Editorial Serif" },
  { id: "mono-tech", label: "Technical Mono", preview: "Engineering Header" },
];

export const RESUME_ACCENTS: {
  id: ResumeAccentColor;
  label: string;
  swatchClass: string;
  sidebarBg: string;
  headingText: string;
  borderAccent: string;
  pillClass: string;
}[] = [
  {
    id: "navy",
    label: "Executive Navy",
    swatchClass: "bg-slate-900",
    sidebarBg: "bg-slate-900 text-white",
    headingText: "text-slate-900",
    borderAccent: "border-slate-900",
    pillClass: "border-slate-300 bg-slate-100 text-slate-800",
  },
  {
    id: "electric",
    label: "Electric Blue",
    swatchClass: "bg-blue-700",
    sidebarBg: "bg-blue-950 text-white",
    headingText: "text-blue-800",
    borderAccent: "border-blue-700",
    pillClass: "border-blue-200 bg-blue-50 text-blue-900",
  },
  {
    id: "teal",
    label: "Deep Teal",
    swatchClass: "bg-teal-700",
    sidebarBg: "bg-teal-950 text-white",
    headingText: "text-teal-800",
    borderAccent: "border-teal-700",
    pillClass: "border-teal-200 bg-teal-50 text-teal-900",
  },
  {
    id: "slate",
    label: "Charcoal Minimal",
    swatchClass: "bg-zinc-800",
    sidebarBg: "bg-zinc-900 text-white",
    headingText: "text-zinc-900",
    borderAccent: "border-zinc-800",
    pillClass: "border-zinc-300 bg-zinc-100 text-zinc-800",
  },
];

function resolveFontStyle(fontFamily?: ResumeFontOption): React.CSSProperties {
  switch (fontFamily) {
    case "inter":
      return {
        fontFamily: "var(--font-inter), Inter, system-ui, sans-serif",
      };
    case "serif":
      return {
        fontFamily: "var(--font-merriweather), Georgia, serif",
      };
    case "mono-tech":
      return {
        fontFamily: "var(--font-plus-jakarta), system-ui, sans-serif",
      };
    case "jakarta":
    default:
      return {
        fontFamily: "var(--font-plus-jakarta), system-ui, sans-serif",
      };
  }
}

export function ResumePreviewSheet({
  contactInfo,
  summary,
  education,
  skills,
  projects,
  experience,
  achievementsList,
}: ResumePreviewSheetProps) {
  const template: ResumeTemplateId = contactInfo.templateId ?? "classic-ats";
  const font: ResumeFontOption = contactInfo.fontFamily ?? "jakarta";
  const accent =
    RESUME_ACCENTS.find((a) => a.id === contactInfo.accentColor) ??
    RESUME_ACCENTS[0];

  const hasPhoto = Boolean(contactInfo.showPhoto && contactInfo.photoDataUrl);
  const isMonoHeader = font === "mono-tech";

  const contactItems = [
    contactInfo.email,
    contactInfo.phone,
    contactInfo.location,
    contactInfo.linkedin,
    contactInfo.githubOrPortfolio,
  ].filter(Boolean);

  const hasEdu = education.some((e) => e.institution || e.degree);
  const hasSkills = skills.some((s) => s.items.trim());
  const hasProjects = projects.some(
    (p) => p.title.trim() || p.bullets.some((b) => b.trim())
  );
  const hasExperience = experience.some(
    (ex) => ex.organization.trim() || ex.role.trim()
  );

  const headingClass = `text-xs font-bold uppercase tracking-wider ${accent.headingText} ${
    isMonoHeader ? "font-mono" : ""
  }`;

  // 1. Modern Split Sidebar Template
  if (template === "modern-sidebar") {
    return (
      <div
        id="resume-print-sheet"
        style={resolveFontStyle(font)}
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm text-slate-900 grid sm:grid-cols-12 min-h-[720px]"
      >
        {/* Left Accent Column */}
        <aside className={`sm:col-span-4 p-6 space-y-6 ${accent.sidebarBg}`}>
          <div className="space-y-3">
            {hasPhoto && (
              <div className="mx-auto sm:mx-0 h-24 w-24 overflow-hidden rounded-xl border-2 border-white/25 bg-white/10 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={contactInfo.photoDataUrl}
                  alt={contactInfo.fullName || "Candidate headshot"}
                  className="h-full w-full object-cover"
                />
              </div>
            )}
            <div>
              <h3
                className={`text-lg font-bold tracking-tight text-white leading-snug ${
                  isMonoHeader ? "font-mono" : ""
                }`}
              >
                {contactInfo.fullName || "Your Full Name"}
              </h3>
            </div>
          </div>

          {/* Contact */}
          <div className="space-y-1.5 border-t border-white/15 pt-4 text-[11px] text-slate-200">
            <p className="font-bold uppercase tracking-wider text-white/80 text-[10px]">
              Contact
            </p>
            {contactItems.length > 0 ? (
              contactItems.map((item, i) => (
                <p key={i} className="break-all leading-relaxed">
                  {item}
                </p>
              ))
            ) : (
              <p className="text-white/60">email@university.edu</p>
            )}
          </div>

          {/* Skills */}
          {hasSkills && (
            <div className="space-y-2.5 border-t border-white/15 pt-4 text-[11px]">
              <p className="font-bold uppercase tracking-wider text-white/80 text-[10px]">
                Technical Skills
              </p>
              {skills.map(
                (s, i) =>
                  s.items.trim() && (
                    <div key={i} className="space-y-0.5">
                      <p className="font-semibold text-white">
                        {s.category || "Skills"}
                      </p>
                      <p className="text-slate-300 leading-relaxed">{s.items}</p>
                    </div>
                  )
              )}
            </div>
          )}

          {/* Achievements */}
          {achievementsList.length > 0 && (
            <div className="space-y-2 border-t border-white/15 pt-4 text-[11px]">
              <p className="font-bold uppercase tracking-wider text-white/80 text-[10px]">
                Certifications &amp; Awards
              </p>
              <ul className="list-disc pl-4 space-y-1 text-slate-200">
                {achievementsList.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>
          )}
        </aside>

        {/* Right Main Body */}
        <div className="sm:col-span-8 p-6 sm:p-7 space-y-5 bg-white">
          {summary.trim() && (
            <section>
              <h4
                className={`${headingClass} border-b border-slate-200 pb-1 mb-1.5`}
              >
                Profile Summary
              </h4>
              <p className="text-xs leading-relaxed text-slate-700">{summary}</p>
            </section>
          )}

          {hasExperience && (
            <section>
              <h4
                className={`${headingClass} border-b border-slate-200 pb-1 mb-2`}
              >
                Experience
              </h4>
              <div className="space-y-3">
                {experience.map(
                  (ex, i) =>
                    (ex.organization.trim() || ex.role.trim()) && (
                      <div key={i} className="text-xs">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <p className="font-bold text-slate-900">
                            {ex.role || "Role"} — {ex.organization}
                          </p>
                          {ex.duration && (
                            <span className="font-mono text-[11px] text-slate-500">
                              {ex.duration}
                            </span>
                          )}
                        </div>
                        <ul className="mt-1 list-disc pl-4 space-y-0.5 text-slate-700">
                          {ex.bullets
                            .filter((b) => b.trim())
                            .map((b, bi) => (
                              <li key={bi}>{b}</li>
                            ))}
                        </ul>
                      </div>
                    )
                )}
              </div>
            </section>
          )}

          {hasProjects && (
            <section>
              <h4
                className={`${headingClass} border-b border-slate-200 pb-1 mb-2`}
              >
                Engineering Projects
              </h4>
              <div className="space-y-3">
                {projects.map(
                  (p, i) =>
                    (p.title.trim() || p.bullets.some((b) => b.trim())) && (
                      <div key={i} className="text-xs">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <p className="font-bold text-slate-900">
                            {p.title || "Engineering Project"}
                            {p.techOrTools && (
                              <span className="font-normal text-slate-600">
                                {" "}
                                | {p.techOrTools}
                              </span>
                            )}
                          </p>
                          {p.duration && (
                            <span className="font-mono text-[11px] text-slate-500">
                              {p.duration}
                            </span>
                          )}
                        </div>
                        <ul className="mt-1 list-disc pl-4 space-y-0.5 text-slate-700">
                          {p.bullets
                            .filter((b) => b.trim())
                            .map((b, bi) => (
                              <li key={bi}>{b}</li>
                            ))}
                        </ul>
                      </div>
                    )
                )}
              </div>
            </section>
          )}

          {hasEdu && (
            <section>
              <h4
                className={`${headingClass} border-b border-slate-200 pb-1 mb-2`}
              >
                Education
              </h4>
              <div className="space-y-2">
                {education.map(
                  (edu, i) =>
                    (edu.institution || edu.degree) && (
                      <div
                        key={i}
                        className="flex flex-wrap items-baseline justify-between gap-2 text-xs"
                      >
                        <div>
                          <p className="font-bold text-slate-900">
                            {edu.institution || "University Name"}
                          </p>
                          <p className="text-slate-700">
                            {[edu.degree, edu.branch].filter(Boolean).join(" in ")}
                          </p>
                        </div>
                        <div className="text-right text-slate-600 font-mono text-[11px]">
                          {edu.graduationYear && (
                            <p>Class of {edu.graduationYear}</p>
                          )}
                          {edu.cgpa && <p>CGPA: {edu.cgpa}</p>}
                        </div>
                      </div>
                    )
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    );
  }

  // 2. Single-column Templates: classic-ats, minimal-tech, executive-serif
  const isMinimalTech = template === "minimal-tech";
  const isExecutiveSerif = template === "executive-serif";

  return (
    <div
      id="resume-print-sheet"
      style={resolveFontStyle(font)}
      className={`rounded-2xl border border-slate-200 bg-white shadow-sm text-slate-900 overflow-hidden ${
        isMinimalTech ? `border-t-4 ${accent.borderAccent}` : ""
      }`}
    >
      <div className="p-6 sm:p-8 space-y-5">
        {/* Header */}
        <div
          className={`flex items-center justify-between gap-4 pb-3.5 ${
            isExecutiveSerif
              ? `border-b-2 ${accent.borderAccent}`
              : "border-b border-slate-300"
          }`}
        >
          <div
            className={
              hasPhoto || isMinimalTech
                ? "text-left flex-1 min-w-0"
                : "text-center flex-1 min-w-0"
            }
          >
            <h3
              className={`text-xl font-bold tracking-tight ${accent.headingText} ${
                isExecutiveSerif ? "" : "uppercase"
              } ${isMonoHeader ? "font-mono" : ""}`}
            >
              {contactInfo.fullName || "Your Full Name"}
            </h3>
            <p
              className={`mt-1 text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1 ${
                hasPhoto || isMinimalTech ? "justify-start" : "justify-center"
              }`}
            >
              {contactItems.join("  •  ") ||
                "email@university.edu • LinkedIn • GitHub"}
            </p>
          </div>

          {hasPhoto && (
            <div
              className={`h-20 w-20 shrink-0 overflow-hidden border ${accent.borderAccent} bg-slate-50 shadow-2xs ${
                isMinimalTech ? "rounded-full" : "rounded-lg"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={contactInfo.photoDataUrl}
                alt={contactInfo.fullName || "Candidate headshot"}
                className="h-full w-full object-cover"
              />
            </div>
          )}
        </div>

        {/* Summary */}
        {summary.trim() && (
          <section>
            <h4
              className={`${headingClass} border-b ${
                isExecutiveSerif ? "border-slate-300" : "border-slate-200"
              } pb-1 mb-1.5`}
            >
              Summary
            </h4>
            <p className="text-xs leading-relaxed text-slate-700">{summary}</p>
          </section>
        )}

        {/* Education */}
        {hasEdu && (
          <section>
            <h4
              className={`${headingClass} border-b ${
                isExecutiveSerif ? "border-slate-300" : "border-slate-200"
              } pb-1 mb-2`}
            >
              Education
            </h4>
            <div className="space-y-2">
              {education.map(
                (edu, i) =>
                  (edu.institution || edu.degree) && (
                    <div
                      key={i}
                      className="flex flex-wrap items-baseline justify-between gap-2 text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-900">
                          {edu.institution || "University Name"}
                        </p>
                        <p className="text-slate-700">
                          {[edu.degree, edu.branch].filter(Boolean).join(" in ")}
                        </p>
                      </div>
                      <div className="text-right text-slate-600 font-mono text-[11px]">
                        {edu.graduationYear && <p>Class of {edu.graduationYear}</p>}
                        {edu.cgpa && <p>CGPA: {edu.cgpa}</p>}
                      </div>
                    </div>
                  )
              )}
            </div>
          </section>
        )}

        {/* Skills */}
        {hasSkills && (
          <section>
            <h4
              className={`${headingClass} border-b ${
                isExecutiveSerif ? "border-slate-300" : "border-slate-200"
              } pb-1 mb-2`}
            >
              Technical Skills
            </h4>
            {isMinimalTech ? (
              <div className="space-y-2 text-xs">
                {skills.map(
                  (s, i) =>
                    s.items.trim() && (
                      <div key={i} className="flex flex-wrap items-center gap-1.5">
                        <strong className="text-slate-900 mr-1">
                          {s.category || "Skills"}:
                        </strong>
                        {s.items
                          .split(",")
                          .map((token) => token.trim())
                          .filter(Boolean)
                          .map((token, ti) => (
                            <span
                              key={ti}
                              className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${accent.pillClass}`}
                            >
                              {token}
                            </span>
                          ))}
                      </div>
                    )
                )}
              </div>
            ) : (
              <div className="space-y-1 text-xs">
                {skills.map(
                  (s, i) =>
                    s.items.trim() && (
                      <p key={i} className="text-slate-700">
                        <strong className="text-slate-900">
                          {s.category || "Skills"}:
                        </strong>{" "}
                        {s.items}
                      </p>
                    )
                )}
              </div>
            )}
          </section>
        )}

        {/* Projects */}
        {hasProjects && (
          <section>
            <h4
              className={`${headingClass} border-b ${
                isExecutiveSerif ? "border-slate-300" : "border-slate-200"
              } pb-1 mb-2`}
            >
              Engineering Projects
            </h4>
            <div className="space-y-3">
              {projects.map(
                (p, i) =>
                  (p.title.trim() || p.bullets.some((b) => b.trim())) && (
                    <div key={i} className="text-xs">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="font-bold text-slate-900">
                          {p.title || "Engineering Project"}
                          {p.techOrTools && (
                            <span className="font-normal text-slate-600">
                              {" "}
                              | {p.techOrTools}
                            </span>
                          )}
                        </p>
                        {p.duration && (
                          <span className="font-mono text-[11px] text-slate-500">
                            {p.duration}
                          </span>
                        )}
                      </div>
                      <ul className="mt-1 list-disc pl-4 space-y-0.5 text-slate-700">
                        {p.bullets
                          .filter((b) => b.trim())
                          .map((b, bi) => (
                            <li key={bi}>{b}</li>
                          ))}
                      </ul>
                    </div>
                  )
              )}
            </div>
          </section>
        )}

        {/* Experience */}
        {hasExperience && (
          <section>
            <h4
              className={`${headingClass} border-b ${
                isExecutiveSerif ? "border-slate-300" : "border-slate-200"
              } pb-1 mb-2`}
            >
              Experience
            </h4>
            <div className="space-y-3">
              {experience.map(
                (ex, i) =>
                  (ex.organization.trim() || ex.role.trim()) && (
                    <div key={i} className="text-xs">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="font-bold text-slate-900">
                          {ex.role || "Role"} — {ex.organization}
                        </p>
                        {ex.duration && (
                          <span className="font-mono text-[11px] text-slate-500">
                            {ex.duration}
                          </span>
                        )}
                      </div>
                      <ul className="mt-1 list-disc pl-4 space-y-0.5 text-slate-700">
                        {ex.bullets
                          .filter((b) => b.trim())
                          .map((b, bi) => (
                            <li key={bi}>{b}</li>
                          ))}
                      </ul>
                    </div>
                  )
              )}
            </div>
          </section>
        )}

        {/* Achievements */}
        {achievementsList.length > 0 && (
          <section>
            <h4
              className={`${headingClass} border-b ${
                isExecutiveSerif ? "border-slate-300" : "border-slate-200"
              } pb-1 mb-2`}
            >
              Achievements &amp; Certifications
            </h4>
            <ul className="list-disc pl-4 space-y-0.5 text-xs text-slate-700">
              {achievementsList.map((a, i) => (
                <li key={i}>{a}</li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
