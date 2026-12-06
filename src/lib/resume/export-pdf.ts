import type {
  ResumeContactInfo,
  ResumeEducationItem,
  ResumeExperienceItem,
  ResumeProjectItem,
  ResumeSkillGroup,
} from "@/lib/gemini/resume";

export interface PdfResumeInput {
  title: string;
  targetRole: string;
  contactInfo: ResumeContactInfo;
  summary: string;
  education: ResumeEducationItem[];
  skills: ResumeSkillGroup[];
  projects: ResumeProjectItem[];
  experience: ResumeExperienceItem[];
  achievements: string[];
}

export interface JdKeywordComparison {
  totalKeywords: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  matchPercentage: number;
}

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "your", "you", "are",
  "will", "have", "has", "was", "were", "can", "able", "about", "across",
  "all", "also", "any", "application", "applications", "based", "been",
  "both", "build", "building", "candidate", "clean", "clear", "collaborate",
  "college", "company", "core", "create", "degree", "demonstrated",
  "design", "develop", "developing", "development", "engineering", "engineers",
  "engineer", "entry", "environment", "equivalent", "experience", "excellent",
  "familiar", "fast", "field", "focus", "good", "graduate", "hands", "have",
  "help", "high", "ideal", "including", "industry", "intern", "internship",
  "into", "job", "join", "key", "knowledge", "level", "like", "looking",
  "maintain", "make", "must", "need", "new", "not", "other", "our", "out",
  "own", "part", "people", "performance", "plus", "position", "preferred",
  "problem", "problems", "process", "product", "products", "project",
  "projects", "proven", "quality", "real", "related", "reliable", "required",
  "requirements", "responsibilities", "role", "roles", "scalable", "seeking",
  "services", "skills", "solid", "solution", "solutions", "solving", "some",
  "strong", "student", "students", "support", "system", "systems", "team",
  "teams", "tech", "technical", "technology", "their", "them", "then",
  "these", "they", "through", "time", "tools", "understand", "understanding",
  "use", "using", "very", "want", "well", "what", "when", "where", "which",
  "while", "who", "work", "working", "world", "would", "write", "writing",
  "year", "years",
]);

/**
 * Compares a pasted Job Description against the resume content and computes
 * matched keywords, missing keywords, and percentage coverage.
 */
export function compareResumeToJobDescription(
  resumeText: string,
  jobDescription: string
): JdKeywordComparison | null {
  const jdClean = jobDescription.trim();
  if (jdClean.length < 25) return null;

  const resumeLower = resumeText.toLowerCase();
  const rawTokens = jdClean
    .replace(/[/,;:|()[\]{}•]+/g, " ")
    .split(/\s+/)
    .map((w) => w.replace(/^[^a-zA-Z0-9+#.]+|[^a-zA-Z0-9+#.]+$/g, ""))
    .filter((w) => w.length >= 2);

  const uniqueKeywords = new Map<string, string>();
  for (const tok of rawTokens) {
    const lower = tok.toLowerCase();
    if (STOP_WORDS.has(lower)) continue;
    if (/^\d+$/.test(lower)) continue;
    // Keep acronyms, capitalized technical terms, terms with symbols (c++, c#, node.js, ci/cd), or domain keywords >= 3 chars
    const isTechnicalShape =
      /[+#.]/.test(tok) ||
      /^[A-Z0-9]{2,}$/.test(tok) ||
      (/^[A-Z]/.test(tok) && tok.length >= 3) ||
      lower.length >= 4;
    if (!isTechnicalShape) continue;
    if (!uniqueKeywords.has(lower)) {
      uniqueKeywords.set(lower, tok);
    }
    if (uniqueKeywords.size >= 30) break;
  }

  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  for (const [lower, display] of uniqueKeywords.entries()) {
    if (resumeLower.includes(lower)) {
      matchedKeywords.push(display);
    } else {
      missingKeywords.push(display);
    }
  }

  const totalKeywords = matchedKeywords.length + missingKeywords.length;
  const matchPercentage =
    totalKeywords > 0
      ? Math.round((matchedKeywords.length / totalKeywords) * 100)
      : 0;

  return {
    totalKeywords,
    matchedKeywords: matchedKeywords.slice(0, 18),
    missingKeywords: missingKeywords.slice(0, 18),
    matchPercentage,
  };
}

function toAsciiSafe(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2022/g, "-")
    .replace(/\s+/g, " ")
    .replace(/[^\x20-\x7E]/g, "")
    .trim();
}

function escapePdfLiteral(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapLine(text: string, maxChars: number): string[] {
  const safe = toAsciiSafe(text);
  if (!safe) return [];
  const words = safe.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Generates an ATS-clean, selectable-text A4 PDF 1.4 binary Blob using standard
 * PDF Type1 fonts (Helvetica & Helvetica-Bold) with zero external dependencies.
 */
export function buildResumePdfBlob(resume: PdfResumeInput): Blob {
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const marginX = 46;
  const topY = pageHeight - 46;
  const bottomY = 46;

  const pages: string[][] = [[]];
  let cursorY = topY;

  function ensureSpace(heightNeeded: number) {
    if (cursorY - heightNeeded < bottomY) {
      pages.push([]);
      cursorY = topY;
    }
  }

  function pushCmd(cmd: string) {
    pages[pages.length - 1].push(cmd);
  }

  function drawText(
    text: string,
    x: number,
    y: number,
    size: number,
    bold = false
  ) {
    const fontRef = bold ? "/F2" : "/F1";
    const safe = escapePdfLiteral(toAsciiSafe(text));
    pushCmd(
      `BT ${fontRef} ${size} Tf 0.04 0.09 0.16 rg 1 0 0 1 ${x.toFixed(
        2
      )} ${y.toFixed(2)} Tm (${safe}) Tj ET`
    );
  }

  function drawRule(y: number) {
    pushCmd(
      `0.78 0.82 0.88 RG 0.6 w ${marginX.toFixed(2)} ${y.toFixed(2)} m ${(
        pageWidth - marginX
      ).toFixed(2)} ${y.toFixed(2)} l S`
    );
  }

  function drawSectionHeader(title: string) {
    ensureSpace(28);
    cursorY -= 8;
    drawText(title.toUpperCase(), marginX, cursorY, 10, true);
    cursorY -= 5;
    drawRule(cursorY);
    cursorY -= 12;
  }

  // Name & Target Role
  const displayName =
    toAsciiSafe(resume.contactInfo.fullName) || "Engineering Candidate";
  drawText(displayName, marginX, cursorY, 18, true);
  cursorY -= 16;

  if (resume.targetRole.trim()) {
    drawText(resume.targetRole, marginX, cursorY, 10.5, true);
    cursorY -= 14;
  }

  const contactParts = [
    resume.contactInfo.email,
    resume.contactInfo.phone,
    resume.contactInfo.location,
    resume.contactInfo.linkedin,
    resume.contactInfo.githubOrPortfolio,
    resume.contactInfo.portfolioUrl,
  ]
    .map((p) => toAsciiSafe(p || ""))
    .filter(Boolean);

  if (contactParts.length > 0) {
    for (const line of wrapLine(contactParts.join(" | "), 92)) {
      ensureSpace(14);
      drawText(line, marginX, cursorY, 8.8, false);
      cursorY -= 12;
    }
  }
  cursorY -= 4;

  // Summary
  if (resume.summary.trim()) {
    drawSectionHeader("Professional Summary");
    for (const line of wrapLine(resume.summary, 94)) {
      ensureSpace(14);
      drawText(line, marginX, cursorY, 9.5, false);
      cursorY -= 13;
    }
  }

  // Education
  const validEdu = resume.education.filter(
    (e) => e.institution.trim() || e.degree.trim()
  );
  if (validEdu.length > 0) {
    drawSectionHeader("Education");
    for (const edu of validEdu) {
      ensureSpace(26);
      const heading = [edu.degree, edu.branch].filter(Boolean).join(" - ");
      const meta = [
        edu.institution,
        edu.graduationYear ? `Class of ${edu.graduationYear}` : "",
        edu.cgpa ? `CGPA: ${edu.cgpa}` : "",
      ]
        .filter(Boolean)
        .join(" | ");
      if (heading) {
        drawText(heading, marginX, cursorY, 10, true);
        cursorY -= 13;
      }
      if (meta) {
        for (const line of wrapLine(meta, 94)) {
          ensureSpace(13);
          drawText(line, marginX, cursorY, 9, false);
          cursorY -= 12.5;
        }
      }
    }
  }

  // Skills
  const validSkills = resume.skills.filter(
    (s) => s.category.trim() && s.items.trim()
  );
  if (validSkills.length > 0) {
    drawSectionHeader("Technical Skills");
    for (const grp of validSkills) {
      for (const line of wrapLine(`${grp.category}: ${grp.items}`, 94)) {
        ensureSpace(14);
        drawText(line, marginX, cursorY, 9.3, false);
        cursorY -= 13;
      }
    }
  }

  // Experience
  const validExp = resume.experience.filter(
    (e) => e.organization.trim() || e.role.trim()
  );
  if (validExp.length > 0) {
    drawSectionHeader("Experience & Internships");
    for (const exp of validExp) {
      ensureSpace(28);
      const headerLine = [exp.role, exp.organization, exp.duration]
        .filter(Boolean)
        .join(" | ");
      drawText(headerLine, marginX, cursorY, 10, true);
      cursorY -= 13.5;
      for (const bullet of exp.bullets.filter((b) => b.trim())) {
        const lines = wrapLine(`- ${bullet}`, 90);
        for (const line of lines) {
          ensureSpace(13);
          drawText(line, marginX + 8, cursorY, 9.2, false);
          cursorY -= 12.5;
        }
      }
      cursorY -= 3;
    }
  }

  // Projects
  const validProj = resume.projects.filter((p) => p.title.trim());
  if (validProj.length > 0) {
    drawSectionHeader("Engineering Projects");
    for (const proj of validProj) {
      ensureSpace(28);
      const header = [proj.title, proj.techOrTools, proj.duration]
        .filter(Boolean)
        .join(" | ");
      drawText(header, marginX, cursorY, 10, true);
      cursorY -= 13.5;
      if (proj.link?.trim()) {
        drawText(`Link: ${proj.link}`, marginX + 8, cursorY, 8.6, false);
        cursorY -= 12;
      }
      for (const bullet of proj.bullets.filter((b) => b.trim())) {
        const lines = wrapLine(`- ${bullet}`, 90);
        for (const line of lines) {
          ensureSpace(13);
          drawText(line, marginX + 8, cursorY, 9.2, false);
          cursorY -= 12.5;
        }
      }
      cursorY -= 3;
    }
  }

  // Achievements
  const validAch = resume.achievements.filter((a) => a.trim());
  if (validAch.length > 0) {
    drawSectionHeader("Achievements & Certifications");
    for (const ach of validAch) {
      for (const line of wrapLine(`- ${ach}`, 90)) {
        ensureSpace(13);
        drawText(line, marginX + 8, cursorY, 9.2, false);
        cursorY -= 12.5;
      }
    }
  }

  // Assemble valid PDF 1.4 object table
  const objects: string[] = [];
  // 1: Catalog, 2: Pages, 3: F1 Helvetica, 4: F2 Helvetica-Bold
  const firstPageObjId = 5;
  const pageObjIds: number[] = [];

  for (let i = 0; i < pages.length; i += 1) {
    pageObjIds.push(firstPageObjId + i * 2);
  }

  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds
      .map((id) => `${id} 0 R`)
      .join(" ")}] /Count ${pageObjIds.length} >>\nendobj\n`
  );
  objects.push(
    "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n"
  );
  objects.push(
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n"
  );

  for (let i = 0; i < pages.length; i += 1) {
    const pageId = firstPageObjId + i * 2;
    const contentId = pageId + 1;
    const streamData = pages[i].join("\n");
    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );
    objects.push(
      `${contentId} 0 obj\n<< /Length ${streamData.length} >>\nstream\n${streamData}\nendstream\nendobj\n`
    );
  }

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: "application/pdf" });
}

export function downloadResumePdfFile(resume: PdfResumeInput) {
  const blob = buildResumePdfBlob(resume);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  const safeName =
    toAsciiSafe(resume.title || resume.contactInfo.fullName || "resume")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "engineerready-resume";
  anchor.href = url;
  anchor.download = `${safeName}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
