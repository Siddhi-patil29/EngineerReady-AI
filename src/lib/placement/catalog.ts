import { resolveBranch } from "@/data/branches";

export type OpportunityTypeFilter =
  | "all"
  | "internship"
  | "full_time"
  | "campus_get";

export interface LiveJobOpening {
  id: string;
  title: string;
  company: string;
  location: string;
  type: "Internship" | "Full-Time" | "Remote" | "Contract";
  source: "Remotive" | "Arbeitnow" | "Google Search";
  url: string;
  publishedAt: string | null;
  tags: string[];
  compensation?: string;
}

export interface PortalSearchLink {
  portal: string;
  subtitle: string;
  url: string;
  bestFor: string;
}

export interface TargetCompanyItem {
  name: string;
  sector: string;
  typicalRoles: string[];
  hiringTier: "product_tech" | "core_psu" | "service_it" | "startup_intern";
  careersUrl: string;
}

export interface OpportunitySearchResult {
  query: string;
  branchId: string;
  branchCode: string;
  opportunityType: OpportunityTypeFilter;
  location: string;
  liveOpenings: LiveJobOpening[];
  webInsightsSummary: string | null;
  groundedWebLinks: Array<{ title: string; url: string }>;
  portalLinks: PortalSearchLink[];
  targetCompanies: TargetCompanyItem[];
  sourcesChecked: string[];
}

export const BRANCH_COMPANIES: Record<string, TargetCompanyItem[]> = {
  cse: [
    { name: "Microsoft", sector: "Cloud & Product Tech", typicalRoles: ["SDE Intern", "Software Engineer"], hiringTier: "product_tech", careersUrl: "https://careers.microsoft.com/" },
    { name: "Amazon", sector: "Cloud & E-Commerce", typicalRoles: ["SDE Intern (6M)", "SDE-1"], hiringTier: "product_tech", careersUrl: "https://www.amazon.jobs/" },
    { name: "Atlassian", sector: "Enterprise SaaS", typicalRoles: ["SWE Intern", "Graduate SWE"], hiringTier: "product_tech", careersUrl: "https://www.atlassian.com/company/careers" },
    { name: "Razorpay", sector: "Fintech Product", typicalRoles: ["Backend Intern", "Full Stack Engineer"], hiringTier: "product_tech", careersUrl: "https://razorpay.com/jobs/" },
    { name: "TCS Digital / Prime", sector: "IT Services & Consulting", typicalRoles: ["Systems Engineer", "Digital Ninja/Prime"], hiringTier: "service_it", careersUrl: "https://www.tcs.com/careers" },
    { name: "Zomato / Swiggy", sector: "Consumer Tech", typicalRoles: ["SDE Intern", "Backend Engineer"], hiringTier: "startup_intern", careersUrl: "https://www.zomato.com/careers" },
  ],
  it: [
    { name: "Flipkart", sector: "E-Commerce Platform", typicalRoles: ["SDE Intern", "Associate Cloud Engineer"], hiringTier: "product_tech", careersUrl: "https://www.flipkartcareers.com/" },
    { name: "Zoho", sector: "SaaS Products", typicalRoles: ["Software Developer Intern", "Member Technical Staff"], hiringTier: "product_tech", careersUrl: "https://www.zoho.com/careers/" },
    { name: "ServiceNow", sector: "Enterprise Cloud", typicalRoles: ["Associate Software Engineer", "SWE Intern"], hiringTier: "product_tech", careersUrl: "https://careers.servicenow.com/" },
    { name: "Infosys", sector: "IT Consulting", typicalRoles: ["Specialist Programmer", "Systems Engineer"], hiringTier: "service_it", careersUrl: "https://www.infosys.com/careers/" },
    { name: "Accenture", sector: "Technology Consulting", typicalRoles: ["ASE", "App Development Intern"], hiringTier: "service_it", careersUrl: "https://www.accenture.com/in-en/careers" },
  ],
  "ai-ds": [
    { name: "Google", sector: "AI & Search", typicalRoles: ["STEP Intern", "ML Software Engineer"], hiringTier: "product_tech", careersUrl: "https://www.google.com/about/careers/applications/" },
    { name: "NVIDIA", sector: "AI Computing & GPUs", typicalRoles: ["Deep Learning Intern", "AI Systems Engineer"], hiringTier: "product_tech", careersUrl: "https://www.nvidia.com/en-us/about-nvidia/careers/" },
    { name: "Fractal Analytics", sector: "AI & Decision Science", typicalRoles: ["Data Science Intern", "AI Engineer"], hiringTier: "product_tech", careersUrl: "https://fractal.ai/careers/" },
    { name: "Mu Sigma", sector: "Analytics", typicalRoles: ["Decision Scientist Trainee"], hiringTier: "service_it", careersUrl: "https://www.mu-sigma.com/careers" },
    { name: "Sarvam AI", sector: "Generative AI Startup", typicalRoles: ["ML Engineering Intern", "Applied AI Engineer"], hiringTier: "startup_intern", careersUrl: "https://www.sarvam.ai/careers" },
  ],
  entc: [
    { name: "Qualcomm", sector: "Semiconductors & 5G", typicalRoles: ["Interim Intern", "Modem / VLSI Engineer"], hiringTier: "core_psu", careersUrl: "https://www.qualcomm.com/company/careers" },
    { name: "Texas Instruments", sector: "Analog & Embedded IC", typicalRoles: ["Analog/Digital Intern", "Embedded Engineer"], hiringTier: "core_psu", careersUrl: "https://careers.ti.com/" },
    { name: "Intel", sector: "Silicon & Firmware", typicalRoles: ["Graduate Technical Intern", "RTL Engineer"], hiringTier: "core_psu", careersUrl: "https://jobs.intel.com/" },
    { name: "Samsung R&D", sector: "Telecom & Embedded", typicalRoles: ["Firmware Engineer", "Software Intern"], hiringTier: "product_tech", careersUrl: "https://sec.wd3.myworkdayjobs.com/Samsung_Careers" },
    { name: "KPIT Technologies", sector: "Automotive Embedded", typicalRoles: ["AUTOSAR Trainee", "Embedded C Engineer"], hiringTier: "core_psu", careersUrl: "https://www.kpit.com/careers/" },
  ],
  ee: [
    { name: "Siemens", sector: "Electrification & Power", typicalRoles: ["GET", "Power Systems Intern"], hiringTier: "core_psu", careersUrl: "https://jobs.siemens.com/" },
    { name: "Schneider Electric", sector: "Smart Grids & Energy", typicalRoles: ["Graduate Engineer Trainee", "Switchgear Intern"], hiringTier: "core_psu", careersUrl: "https://www.se.com/ww/en/about-us/careers/overview.jsp" },
    { name: "ABB", sector: "Power & Drives", typicalRoles: ["R&D Intern", "Power Electronics Engineer"], hiringTier: "core_psu", careersUrl: "https://careers.abb/" },
    { name: "Tata Power", sector: "Utilities & Renewables", typicalRoles: ["GET Electrical"], hiringTier: "core_psu", careersUrl: "https://www.tatapower.com/careers" },
  ],
  instrumentation: [
    { name: "Honeywell", sector: "Process Control & DCS", typicalRoles: ["Control Systems Intern", "Instrumentation Engineer"], hiringTier: "core_psu", careersUrl: "https://careers.honeywell.com/" },
    { name: "Emerson", sector: "Industrial Automation", typicalRoles: ["SCADA / DCS Engineer", "Application Intern"], hiringTier: "core_psu", careersUrl: "https://www.emerson.com/en-us/careers" },
    { name: "Yokogawa", sector: "Industrial Measurement", typicalRoles: ["PLC/DCS Graduate Trainee"], hiringTier: "core_psu", careersUrl: "https://www.yokogawa.com/about/careers/" },
    { name: "Rockwell Automation", sector: "Control & PLC Systems", typicalRoles: ["Automation Engineer", "Controls Intern"], hiringTier: "core_psu", careersUrl: "https://www.rockwellautomation.com/en-us/company/careers.html" },
  ],
  "automation-robotics": [
    { name: "ABB Robotics", sector: "Industrial Robotics", typicalRoles: ["Robotics Application Intern", "Controls Engineer"], hiringTier: "core_psu", careersUrl: "https://careers.abb/" },
    { name: "Bosch", sector: "Mechatronics & Mobility", typicalRoles: ["Robotics / ROS Intern", "ADAS Engineer"], hiringTier: "core_psu", careersUrl: "https://www.bosch.in/careers/" },
    { name: "FANUC India", sector: "CNC & Factory Robots", typicalRoles: ["Robotics Automation Trainee"], hiringTier: "core_psu", careersUrl: "https://www.fanucindia.com/careers/" },
    { name: "GreyOrange", sector: "Warehouse Robotics", typicalRoles: ["Robotics Software Intern", "Mechatronics Engineer"], hiringTier: "startup_intern", careersUrl: "https://www.greyorange.com/careers/" },
    { name: "Addverb", sector: "Autonomous Mobile Robots", typicalRoles: ["ROS2 Developer Intern", "Embedded Robotics Engineer"], hiringTier: "startup_intern", careersUrl: "https://addverb.com/careers/" },
  ],
  me: [
    { name: "Tata Motors", sector: "Automotive & EV", typicalRoles: ["GET Mechanical", "CAE / EV Intern"], hiringTier: "core_psu", careersUrl: "https://www.tatamotors.com/careers/" },
    { name: "Mahindra & Mahindra", sector: "Automotive & Farm Tech", typicalRoles: ["Design & R&D Trainee", "Manufacturing Intern"], hiringTier: "core_psu", careersUrl: "https://jobs.mahindra.com/" },
    { name: "Larsen & Toubro (L&T)", sector: "Heavy Engineering", typicalRoles: ["GET Mechanical", "Design Intern"], hiringTier: "core_psu", careersUrl: "https://www.larsentoubro.com/corporate/careers/" },
    { name: "Bajaj Auto", sector: "Mobility Manufacturing", typicalRoles: ["R&D Graduate Engineer"], hiringTier: "core_psu", careersUrl: "https://www.bajajauto.com/careers" },
  ],
  ce: [
    { name: "L&T Construction", sector: "Infrastructure & EPC", typicalRoles: ["GET Civil", "Structural / Site Intern"], hiringTier: "core_psu", careersUrl: "https://www.lntecc.com/careers/" },
    { name: "Tata Projects", sector: "EPC & Metro/Urban", typicalRoles: ["GET Civil", "Planning Intern"], hiringTier: "core_psu", careersUrl: "https://www.tataprojects.com/careers/" },
    { name: "Afcons Infrastructure", sector: "Heavy Civil Engineering", typicalRoles: ["Site Engineer Trainee"], hiringTier: "core_psu", careersUrl: "https://www.afcons.com/en/careers" },
    { name: "WSP / Jacobs", sector: "Structural & BIM Consulting", typicalRoles: ["BIM / Structural Intern"], hiringTier: "core_psu", careersUrl: "https://www.wsp.com/en-in/careers" },
  ],
  che: [
    { name: "Reliance Industries", sector: "Petrochemicals & Energy", typicalRoles: ["GET Chemical", "Process Plant Intern"], hiringTier: "core_psu", careersUrl: "https://careers.ril.com/" },
    { name: "UPL / Pidilite", sector: "Specialty Chemicals", typicalRoles: ["Process Engineering Trainee"], hiringTier: "core_psu", careersUrl: "https://www.upl-ltd.com/careers" },
    { name: "Technip Energies", sector: "Process EPC & Simulation", typicalRoles: ["Process Design Intern", "GET Chemical"], hiringTier: "core_psu", careersUrl: "https://www.technipenergies.com/en/careers" },
    { name: "Dr. Reddy's", sector: "Pharma Process R&D", typicalRoles: ["Technical Trainee"], hiringTier: "core_psu", careersUrl: "https://careers.drreddys.com/" },
  ],
};

export function getBranchTargetCompanies(
  branchId: string
): TargetCompanyItem[] {
  const resolved = resolveBranch(branchId);
  return (
    BRANCH_COMPANIES[resolved.id] ??
    BRANCH_COMPANIES[
      resolved.id === "cse-it"
        ? "cse"
        : resolved.id === "ece"
          ? "entc"
          : "cse"
    ] ??
    BRANCH_COMPANIES.cse
  );
}

export function buildPortalLinks(
  query: string,
  opportunityType: OpportunityTypeFilter,
  location: string
): PortalSearchLink[] {
  const typeWord =
    opportunityType === "internship"
      ? "internship"
      : opportunityType === "campus_get"
        ? "graduate engineer trainee"
        : opportunityType === "full_time"
          ? "fresher entry level"
          : "";
  const fullQuery = [query, typeWord].filter(Boolean).join(" ").trim();
  const qEnc = encodeURIComponent(fullQuery || "engineering internship");
  const slugWords = encodeURIComponent(
    (query || "engineering").toLowerCase().replace(/[^a-z0-9\s]+/g, "").trim()
  );
  const locEnc = encodeURIComponent(location || "India");

  return [
    {
      portal: "Internshala",
      subtitle: "Verified student internships & stipend roles (India & remote)",
      url: `https://internshala.com/internships/keywords-${slugWords}/`,
      bestFor: "Internships",
    },
    {
      portal: "LinkedIn Jobs",
      subtitle: `Live openings matching "${fullQuery}"`,
      url: `https://www.linkedin.com/jobs/search/?keywords=${qEnc}&location=${locEnc}${
        opportunityType === "internship" ? "&f_E=1" : ""
      }`,
      bestFor: "Tech & Corporate",
    },
    {
      portal: "Unstop",
      subtitle: "Campus hiring challenges, hackathons & engineering internships",
      url: `https://unstop.com/${
        opportunityType === "internship" ? "internships" : "jobs"
      }?searchTerm=${qEnc}`,
      bestFor: "Campus Drives",
    },
    {
      portal: "Naukri",
      subtitle: "Graduate Engineer Trainee, fresher & core company postings",
      url: `https://www.naukri.com/${(query || "engineering")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")}-jobs?k=${qEnc}`,
      bestFor: "Fresher & Core",
    },
    {
      portal: "Indeed",
      subtitle: "Broad company & industrial plant openings",
      url: `https://in.indeed.com/jobs?q=${qEnc}&l=${locEnc}`,
      bestFor: "All Branches",
    },
  ];
}
