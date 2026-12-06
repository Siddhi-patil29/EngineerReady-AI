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
  atsSafe: boolean;
}[] = [
  {
    id: "classic-ats",
    name: "Classic Harvard ATS",
    subtitle: "Parser-safe centered single-column",
    atsSafe: true,
  },
  {
    id: "minimal-tech",
    name: "Minimal Tech / SDE",
    subtitle: "Top accent bar & pill skill badges",
    atsSafe: true,
  },
  {
    id: "executive-serif",
    name: "Academic & Core CV",
    subtitle: "Formal rules & core engineering order",
    atsSafe: true,
  },
  {
    id: "timeline-pro",
    name: "Timeline Milestone",
    subtitle: "Left milestone nodes & clean structure",
    atsSafe: true,
  },
  {
    id: "two-tone-banner",
    name: "Executive Banner",
    subtitle: "Full-bleed header banner & clean body",
    atsSafe: true,
  },
  {
    id: "modern-sidebar",
    name: "Executive Split",
    subtitle: "Dark left sidebar with photo & skills",
    atsSafe: false,
  },
  {
    id: "right-sidebar",
    name: "Portfolio Right Rail",
    subtitle: "Soft right rail for skills & awards",
    atsSafe: false,
  },
  {
    id: "compact-grid",
    name: "Dense 1-Page Grid",
    subtitle: "Fits rich projects & labs on 1 page",
    atsSafe: false,
  },
];

export const RESUME_FONTS: {
  id: ResumeFontOption;
  label: string;
  preview: string;
}[] = [
  { id: "jakarta", label: "Plus Jakarta Sans", preview: "Modern Geometric" },
  { id: "inter", label: "Inter", preview: "Clean ATS Standard" },
  { id: "dm-sans", label: "DM Sans", preview: "Crisp Tech Product" },
  { id: "work-sans", label: "Work Sans", preview: "Balanced Recruiter Sans" },
  { id: "space-grotesk", label: "Space Grotesk", preview: "Modern Engineering" },
  { id: "serif", label: "Merriweather", preview: "Classic Editorial Serif" },
  { id: "source-serif", label: "Source Serif 4", preview: "Academic Research Serif" },
  { id: "mono-tech", label: "Technical Mono", preview: "Mono Headings + Sans" },
];

export const RESUME_ACCENTS: {
  id: ResumeAccentColor;
  label: string;
  swatchClass: string;
  sidebarBg: string;
  softBg: string;
  headingText: string;
  borderAccent: string;
  pillClass: string;
}[] = [
  {
    id: "navy",
    label: "Executive Navy",
    swatchClass: "bg-slate-900",
    sidebarBg: "bg-slate-900 text-white",
    softBg: "bg-slate-50 border-slate-200",
    headingText: "text-slate-900",
    borderAccent: "border-slate-900",
    pillClass: "border-slate-300 bg-slate-100 text-slate-800",
  },
  {
    id: "electric",
    label: "Electric Blue",
    swatchClass: "bg-blue-700",
    sidebarBg: "bg-blue-950 text-white",
    softBg: "bg-blue-50/70 border-blue-200",
    headingText: "text-blue-800",
    borderAccent: "border-blue-700",
    pillClass: "border-blue-200 bg-blue-50 text-blue-900",
  },
  {
    id: "teal",
    label: "Deep Teal",
    swatchClass: "bg-teal-700",
    sidebarBg: "bg-teal-950 text-white",
    softBg: "bg-teal-50/60 border-teal-200",
    headingText: "text-teal-800",
    borderAccent: "border-teal-700",
    pillClass: "border-teal-200 bg-teal-50 text-teal-900",
  },
  {
    id: "indigo",
    label: "Royal Indigo",
    swatchClass: "bg-indigo-700",
    sidebarBg: "bg-indigo-950 text-white",
    softBg: "bg-indigo-50/60 border-indigo-200",
    headingText: "text-indigo-800",
    borderAccent: "border-indigo-700",
    pillClass: "border-indigo-200 bg-indigo-50 text-indigo-900",
  },
  {
    id: "burgundy",
    label: "Classic Burgundy",
    swatchClass: "bg-rose-800",
    sidebarBg: "bg-rose-950 text-white",
    softBg: "bg-rose-50/60 border-rose-200",
    headingText: "text-rose-900",
    borderAccent: "border-rose-800",
    pillClass: "border-rose-200 bg-rose-50 text-rose-900",
  },
  {
    id: "slate",
    label: "Charcoal Minimal",
    swatchClass: "bg-zinc-800",
    sidebarBg: "bg-zinc-900 text-white",
    softBg: "bg-zinc-100/70 border-zinc-200",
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
    case "dm-sans":
      return {
        fontFamily: "var(--font-dm-sans), system-ui, sans-serif",
      };
    case "work-sans":
      return {
        fontFamily: "var(--font-work-sans), system-ui, sans-serif",
      };
    case "space-grotesk":
      return {
        fontFamily: "var(--font-space-grotesk), system-ui, sans-serif",
      };
    case "serif":
      return {
        fontFamily: "var(--font-merriweather), Georgia, serif",
      };
    case "source-serif":
      return {
        fontFamily: "var(--font-source-serif), Georgia, serif",
      };
    case "mono-tech":
    case "jakarta":
    default:
      return {
        fontFamily: "var(--font-plus-jakarta), system-ui, sans-serif",
      };
  }
}

function resolvePhotoRadius(shape?: ResumeContactInfo["photoShape"]): string {
  if (shape === "circle") return "rounded-full";
  if (shape === "square") return "rounded-none";
  return "rounded-lg";
}

function CandidatePhoto({
  contactInfo,
  alt,
  className = "h-20 w-20",
}: {
  contactInfo: ResumeContactInfo;
  alt: string;
  className?: string;
}) {
  const radius = resolvePhotoRadius(contactInfo.photoShape);
  const zoom = contactInfo.photoZoom ?? 1;
  const x = contactInfo.photoOffsetX ?? 0;
  const y = contactInfo.photoOffsetY ?? 0;

  return (
    <div className={`shrink-0 overflow-hidden shadow-2xs ${radius} ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={contactInfo.photoDataUrl}
        alt={alt}
        style={{
          transform: `translate(${x}%, ${y}%) scale(${zoom})`,
        }}
        className="h-full w-full object-cover"
      />
    </div>
  );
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
    contactInfo.portfolioUrl,
  ].filter(Boolean);

  const hasEdu = education.some((e) => e.institution || e.degree);
  const hasSkills = skills.some((s) => s.items.trim());
  const hasProjects = projects.some(
    (p) => p.title.trim() || p.bullets.some((b) => b.trim())
  );
  const hasExperience = experience.some(
    (ex) => ex.organization.trim() || ex.role.trim())
  ;

  const headingClass = `text-xs font-bold uppercase tracking-wider ${accent.headingText} ${
    isMonoHeader ? "font-mono" : ""
  }`;

  const renderEducationList = () =>
    education.map(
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
    );

  const renderProjectsList = () =>
    projects.map(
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
                {p.link?.trim() && (
                  <span className="font-normal text-blue-700">
                    {" "}
                    • {p.link.trim()}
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
    );

  const renderExperienceList = () =>
    experience.map(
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
    );

  // Template A: Modern Dark Left Sidebar
  if (template === "modern-sidebar") {
    return (
      <div
        id="resume-print-sheet"
        style={resolveFontStyle(font)}
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm text-slate-900 grid sm:grid-cols-12 min-h-[720px]"
      >
        <aside className={`sm:col-span-4 p-6 space-y-6 ${accent.sidebarBg}`}>
          <div className="space-y-3">
            {hasPhoto && (
              <CandidatePhoto
                contactInfo={contactInfo}
                alt={contactInfo.fullName || "Candidate headshot"}
                className="mx-auto sm:mx-0 h-24 w-24 border-2 border-white/25 bg-white/10"
              />
            )}
            <h3
              className={`text-lg font-bold tracking-tight text-white leading-snug ${
                isMonoHeader ? "font-mono" : ""
              }`}
            >
              {contactInfo.fullName || "Your Full Name"}
            </h3>
          </div>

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

        <div className="sm:col-span-8 p-6 sm:p-7 space-y-5 bg-white">
          {summary.trim() && (
            <section>
              <h4 className={`${headingClass} border-b border-slate-200 pb-1 mb-1.5`}>
                Profile Summary
              </h4>
              <p className="text-xs leading-relaxed text-slate-700">{summary}</p>
            </section>
          )}
          {hasExperience && (
            <section>
              <h4 className={`${headingClass} border-b border-slate-200 pb-1 mb-2`}>
                Experience
              </h4>
              <div className="space-y-3">{renderExperienceList()}</div>
            </section>
          )}
          {hasProjects && (
            <section>
              <h4 className={`${headingClass} border-b border-slate-200 pb-1 mb-2`}>
                Engineering Projects
              </h4>
              <div className="space-y-3">{renderProjectsList()}</div>
            </section>
          )}
          {hasEdu && (
            <section>
              <h4 className={`${headingClass} border-b border-slate-200 pb-1 mb-2`}>
                Education
              </h4>
              <div className="space-y-2">{renderEducationList()}</div>
            </section>
          )}
        </div>
      </div>
    );
  }

  // Template B: Portfolio Right Rail (Soft Accent Right Column)
  if (template === "right-sidebar") {
    return (
      <div
        id="resume-print-sheet"
        style={resolveFontStyle(font)}
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm text-slate-900 min-h-[720px]"
      >
        <div className={`border-b-2 ${accent.borderAccent} px-6 sm:px-8 py-5 flex items-center justify-between gap-4`}>
          <div>
            <h3 className={`text-xl font-bold tracking-tight ${accent.headingText} ${isMonoHeader ? "font-mono" : ""}`}>
              {contactInfo.fullName || "Your Full Name"}
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              {contactItems.join("  •  ") || "email@university.edu • LinkedIn • GitHub"}
            </p>
          </div>
          {hasPhoto && (
            <CandidatePhoto
              contactInfo={contactInfo}
              alt={contactInfo.fullName || "Candidate headshot"}
              className={`h-20 w-20 border-2 ${accent.borderAccent}`}
            />
          )}
        </div>

        <div className="grid sm:grid-cols-12">
          <div className="sm:col-span-8 p-6 sm:p-7 space-y-5">
            {summary.trim() && (
              <section>
                <h4 className={`${headingClass} border-b border-slate-200 pb-1 mb-1.5`}>
                  Summary
                </h4>
                <p className="text-xs leading-relaxed text-slate-700">{summary}</p>
              </section>
            )}
            {hasProjects && (
              <section>
                <h4 className={`${headingClass} border-b border-slate-200 pb-1 mb-2`}>
                  Engineering Projects
                </h4>
                <div className="space-y-3">{renderProjectsList()}</div>
              </section>
            )}
            {hasExperience && (
              <section>
                <h4 className={`${headingClass} border-b border-slate-200 pb-1 mb-2`}>
                  Experience
                </h4>
                <div className="space-y-3">{renderExperienceList()}</div>
              </section>
            )}
          </div>

          <aside className={`sm:col-span-4 border-t sm:border-t-0 sm:border-l p-5 space-y-5 ${accent.softBg}`}>
            {hasEdu && (
              <section className="space-y-2">
                <h4 className={`${headingClass} border-b border-slate-300/70 pb-1`}>
                  Education
                </h4>
                {education.map(
                  (edu, i) =>
                    (edu.institution || edu.degree) && (
                      <div key={i} className="text-xs space-y-0.5">
                        <p className="font-bold text-slate-900">
                          {edu.institution || "University"}
                        </p>
                        <p className="text-slate-700">
                          {[edu.degree, edu.branch].filter(Boolean).join(" • ")}
                        </p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {[edu.graduationYear && `Class of ${edu.graduationYear}`, edu.cgpa && `CGPA ${edu.cgpa}`]
                            .filter(Boolean)
                            .join(" | ")}
                        </p>
                      </div>
                    )
                )}
              </section>
            )}

            {hasSkills && (
              <section className="space-y-2">
                <h4 className={`${headingClass} border-b border-slate-300/70 pb-1`}>
                  Skills &amp; Stack
                </h4>
                {skills.map(
                  (s, i) =>
                    s.items.trim() && (
                      <div key={i} className="text-xs space-y-0.5">
                        <p className="font-semibold text-slate-900">
                          {s.category || "Core"}
                        </p>
                        <p className="text-slate-700 leading-relaxed">{s.items}</p>
                      </div>
                    )
                )}
              </section>
            )}

            {achievementsList.length > 0 && (
              <section className="space-y-1.5">
                <h4 className={`${headingClass} border-b border-slate-300/70 pb-1`}>
                  Achievements
                </h4>
                <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700">
                  {achievementsList.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        </div>
      </div>
    );
  }

  // Template C: Executive Top Banner
  if (template === "two-tone-banner") {
    return (
      <div
        id="resume-print-sheet"
        style={resolveFontStyle(font)}
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm text-slate-900"
      >
        <div className={`px-6 sm:px-8 py-6 flex flex-wrap items-center justify-between gap-4 ${accent.sidebarBg}`}>
          <div className="space-y-1.5 flex-1 min-w-0">
            <h3 className={`text-2xl font-bold tracking-tight text-white ${isMonoHeader ? "font-mono" : ""}`}>
              {contactInfo.fullName || "Your Full Name"}
            </h3>
            <p className="text-xs text-slate-200 flex flex-wrap gap-x-2.5 gap-y-1">
              {contactItems.join("  •  ") || "email@university.edu • LinkedIn • GitHub"}
            </p>
          </div>
          {hasPhoto && (
            <CandidatePhoto
              contactInfo={contactInfo}
              alt={contactInfo.fullName || "Candidate headshot"}
              className="h-20 w-20 border-2 border-white/30 bg-white/10"
            />
          )}
        </div>

        <div className="p-6 sm:p-8 space-y-5">
          {summary.trim() && (
            <section>
              <h4 className={`${headingClass} border-b border-slate-200 pb-1 mb-1.5`}>
                Executive Summary
              </h4>
              <p className="text-xs leading-relaxed text-slate-700">{summary}</p>
            </section>
          )}
          {hasSkills && (
            <section>
              <h4 className={`${headingClass} border-b border-slate-200 pb-1 mb-2`}>
                Core Competencies
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {skills
                  .flatMap((s) =>
                    s.items
                      .split(",")
                      .map((tok) => tok.trim())
                      .filter(Boolean)
                  )
                  .map((tok, i) => (
                    <span
                      key={i}
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${accent.pillClass}`}
                    >
                      {tok}
                    </span>
                  ))}
              </div>
            </section>
          )}
          {hasExperience && (
            <section>
              <h4 className={`${headingClass} border-b border-slate-200 pb-1 mb-2`}>
                Professional Experience
              </h4>
              <div className="space-y-3">{renderExperienceList()}</div>
            </section>
          )}
          {hasProjects && (
            <section>
              <h4 className={`${headingClass} border-b border-slate-200 pb-1 mb-2`}>
                Key Engineering Projects
              </h4>
              <div className="space-y-3">{renderProjectsList()}</div>
            </section>
          )}
          {hasEdu && (
            <section>
              <h4 className={`${headingClass} border-b border-slate-200 pb-1 mb-2`}>
                Education
              </h4>
              <div className="space-y-2">{renderEducationList()}</div>
            </section>
          )}
          {achievementsList.length > 0 && (
            <section>
              <h4 className={`${headingClass} border-b border-slate-200 pb-1 mb-2`}>
                Certifications &amp; Honors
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

  // Template D: Dense 1-Page Compact Grid
  if (template === "compact-grid") {
    return (
      <div
        id="resume-print-sheet"
        style={resolveFontStyle(font)}
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 shadow-sm text-slate-900 space-y-4"
      >
        <div className={`flex items-center justify-between gap-4 border-b-2 ${accent.borderAccent} pb-3`}>
          <div>
            <h3 className={`text-lg font-bold tracking-tight ${accent.headingText} uppercase ${isMonoHeader ? "font-mono" : ""}`}>
              {contactInfo.fullName || "Your Full Name"}
            </h3>
            <p className="mt-0.5 text-[11px] text-slate-600">
              {contactItems.join("  |  ") || "email@university.edu | LinkedIn | GitHub"}
            </p>
          </div>
          {hasPhoto && (
            <CandidatePhoto
              contactInfo={contactInfo}
              alt={contactInfo.fullName || "Candidate headshot"}
              className={`h-16 w-16 border ${accent.borderAccent}`}
            />
          )}
        </div>

        {summary.trim() && (
          <p className="text-[11px] leading-relaxed text-slate-700 border-b border-slate-200 pb-3">
            {summary}
          </p>
        )}

        <div className="grid gap-5 sm:grid-cols-12">
          <div className="sm:col-span-7 space-y-4">
            {hasExperience && (
              <section>
                <h4 className={`${headingClass} border-b border-slate-200 pb-1 mb-1.5`}>
                  Experience
                </h4>
                <div className="space-y-2.5">{renderExperienceList()}</div>
              </section>
            )}
            {hasProjects && (
              <section>
                <h4 className={`${headingClass} border-b border-slate-200 pb-1 mb-1.5`}>
                  Engineering Projects
                </h4>
                <div className="space-y-2.5">{renderProjectsList()}</div>
              </section>
            )}
          </div>

          <div className="sm:col-span-5 space-y-4">
            {hasEdu && (
              <section>
                <h4 className={`${headingClass} border-b border-slate-200 pb-1 mb-1.5`}>
                  Education
                </h4>
                <div className="space-y-2">
                  {education.map(
                    (edu, i) =>
                      (edu.institution || edu.degree) && (
                        <div key={i} className="text-[11px]">
                          <p className="font-bold text-slate-900">
                            {edu.institution}
                          </p>
                          <p className="text-slate-700">
                            {[edu.degree, edu.branch].filter(Boolean).join(" • ")}
                          </p>
                          <p className="font-mono text-[10px] text-slate-500">
                            {[edu.graduationYear && `Class of ${edu.graduationYear}`, edu.cgpa && `CGPA ${edu.cgpa}`]
                              .filter(Boolean)
                              .join(" | ")}
                          </p>
                        </div>
                      )
                  )}
                </div>
              </section>
            )}

            {hasSkills && (
              <section>
                <h4 className={`${headingClass} border-b border-slate-200 pb-1 mb-1.5`}>
                  Skills
                </h4>
                <div className="space-y-1.5 text-[11px]">
                  {skills.map(
                    (s, i) =>
                      s.items.trim() && (
                        <p key={i} className="text-slate-700">
                          <strong className="text-slate-900">
                            {s.category || "Core"}:
                          </strong>{" "}
                          {s.items}
                        </p>
                      )
                  )}
                </div>
              </section>
            )}

            {achievementsList.length > 0 && (
              <section>
                <h4 className={`${headingClass} border-b border-slate-200 pb-1 mb-1.5`}>
                  Certifications
                </h4>
                <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-700">
                  {achievementsList.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Template E: Timeline Milestone (ATS-safe single-column flow with milestone rail)
  if (template === "timeline-pro") {
    return (
      <div
        id="resume-print-sheet"
        style={resolveFontStyle(font)}
        className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm text-slate-900 space-y-5"
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-300 pb-3.5">
          <div>
            <h3 className={`text-xl font-bold tracking-tight ${accent.headingText} ${isMonoHeader ? "font-mono" : ""}`}>
              {contactInfo.fullName || "Your Full Name"}
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              {contactItems.join("  •  ") || "email@university.edu • LinkedIn • GitHub"}
            </p>
          </div>
          {hasPhoto && (
            <CandidatePhoto
              contactInfo={contactInfo}
              alt={contactInfo.fullName || "Candidate headshot"}
              className={`h-20 w-20 border-2 ${accent.borderAccent}`}
            />
          )}
        </div>

        {summary.trim() && (
          <section className={`border-l-2 ${accent.borderAccent} pl-3.5`}>
            <h4 className={`${headingClass} mb-1`}>Career Focus</h4>
            <p className="text-xs leading-relaxed text-slate-700">{summary}</p>
          </section>
        )}

        {hasEdu && (
          <section>
            <h4 className={`${headingClass} border-b border-slate-200 pb-1 mb-2.5`}>
              Education
            </h4>
            <div className="border-l-2 border-slate-200 pl-3.5 space-y-2.5">
              {renderEducationList()}
            </div>
          </section>
        )}

        {hasExperience && (
          <section>
            <h4 className={`${headingClass} border-b border-slate-200 pb-1 mb-2.5`}>
              Experience Timeline
            </h4>
            <div className="border-l-2 border-slate-200 pl-3.5 space-y-3">
              {renderExperienceList()}
            </div>
          </section>
        )}

        {hasProjects && (
          <section>
            <h4 className={`${headingClass} border-b border-slate-200 pb-1 mb-2.5`}>
              Engineering Projects
            </h4>
            <div className="border-l-2 border-slate-200 pl-3.5 space-y-3">
              {renderProjectsList()}
            </div>
          </section>
        )}

        {hasSkills && (
          <section>
            <h4 className={`${headingClass} border-b border-slate-200 pb-1 mb-2`}>
              Technical Stack
            </h4>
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
          </section>
        )}

        {achievementsList.length > 0 && (
          <section>
            <h4 className={`${headingClass} border-b border-slate-200 pb-1 mb-2`}>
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
    );
  }

  // Templates F, G, H: classic-ats, minimal-tech, executive-serif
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
            <CandidatePhoto
              contactInfo={contactInfo}
              alt={contactInfo.fullName || "Candidate headshot"}
              className={`h-20 w-20 border ${accent.borderAccent} bg-slate-50`}
            />
          )}
        </div>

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

        {hasEdu && (
          <section>
            <h4
              className={`${headingClass} border-b ${
                isExecutiveSerif ? "border-slate-300" : "border-slate-200"
              } pb-1 mb-2`}
            >
              Education
            </h4>
            <div className="space-y-2">{renderEducationList()}</div>
          </section>
        )}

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

        {hasProjects && (
          <section>
            <h4
              className={`${headingClass} border-b ${
                isExecutiveSerif ? "border-slate-300" : "border-slate-200"
              } pb-1 mb-2`}
            >
              Engineering Projects
            </h4>
            <div className="space-y-3">{renderProjectsList()}</div>
          </section>
        )}

        {hasExperience && (
          <section>
            <h4
              className={`${headingClass} border-b ${
                isExecutiveSerif ? "border-slate-300" : "border-slate-200"
              } pb-1 mb-2`}
            >
              Experience
            </h4>
            <div className="space-y-3">{renderExperienceList()}</div>
          </section>
        )}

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
