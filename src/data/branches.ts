export interface EngineeringBranch {
  id: string;
  code: string;
  name: string;
  shortName: string;
  tagline: string;
  coreSubjects: string[];
  targetRoles: string[];
  interviewFocus: string;
  toolsAndStandards: string[];
}

export const CUSTOM_BRANCH_VALUE = "__other__";

export const ENGINEERING_BRANCHES: EngineeringBranch[] = [
  {
    id: "cse",
    code: "CSE",
    name: "Computer Science & Engineering",
    shortName: "Computer Science",
    tagline:
      "Algorithms, operating systems, distributed computing, and software engineering.",
    coreSubjects: [
      "Data Structures & Algorithms",
      "Operating Systems & Concurrency",
      "Database Management Systems",
      "Computer Networks & System Design",
    ],
    targetRoles: [
      "Software Development Engineer",
      "Backend / Distributed Systems Engineer",
      "Full-Stack Engineer",
      "SRE / Cloud Engineer",
    ],
    interviewFocus:
      "Live DSA problem-solving, clean API design, and scalable architecture defense.",
    toolsAndStandards: [
      "Git & CI/CD",
      "SQL / PostgreSQL",
      "Docker & Kubernetes",
      "REST & GraphQL",
    ],
  },
  {
    id: "it",
    code: "IT",
    name: "Information Technology",
    shortName: "Information Tech (IT)",
    tagline:
      "Web/cloud platforms, enterprise software systems, cybersecurity, and DevOps.",
    coreSubjects: [
      "Web Engineering & Cloud Architecture",
      "Database Systems & Data Modeling",
      "Network Security & Cryptography",
      "Software Engineering & DevOps",
    ],
    targetRoles: [
      "Full-Stack Web Engineer",
      "Cloud & DevOps Engineer",
      "Cybersecurity Analyst",
      "Enterprise Application Engineer",
    ],
    interviewFocus:
      "Full-stack architecture tradeoffs, database queries, API security, and CI/CD delivery.",
    toolsAndStandards: [
      "TypeScript / React / Node",
      "AWS / Vercel Cloud",
      "PostgreSQL & Redis",
      "OAuth2 & OWASP Security",
    ],
  },
  {
    id: "ai-ds",
    code: "AI & DS",
    name: "Artificial Intelligence & Data Science",
    shortName: "AI & Data Science",
    tagline:
      "Applied machine learning, statistical modeling, data pipelines, and MLOps.",
    coreSubjects: [
      "Linear Algebra & Probability",
      "Machine Learning & Deep Learning",
      "Data Engineering & ETL",
      "Model Evaluation & Responsible AI",
    ],
    targetRoles: [
      "ML Engineer",
      "Data Scientist",
      "Data Analyst",
      "Applied AI Developer",
    ],
    interviewFocus:
      "Feature engineering tradeoffs, model diagnostics, SQL analytics, and case studies.",
    toolsAndStandards: [
      "Python & PyTorch",
      "SQL & Spark",
      "Experiment Tracking",
      "Vector Retrieval",
    ],
  },
  {
    id: "entc",
    code: "ENTC",
    name: "Electronics & Telecommunication Engineering",
    shortName: "ENTC / ECE",
    tagline:
      "VLSI design, embedded firmware, signal processing, RF telecom, and hardware co-design.",
    coreSubjects: [
      "Digital Logic & VLSI Design",
      "Microcontrollers & Embedded C",
      "Signals, Systems & DSP",
      "Telecom & RF Communication",
    ],
    targetRoles: [
      "Embedded Systems Engineer",
      "RTL / VLSI Design Engineer",
      "Telecom & Network Engineer",
      "IoT Firmware Developer",
    ],
    interviewFocus:
      "Timing analysis, finite state machines, register-level C, DSP filters, and protocol debugging.",
    toolsAndStandards: [
      "Verilog / SystemVerilog",
      "ARM & RTOS",
      "SPICE / Timing Tools",
      "SPI / I2C / UART / 5G",
    ],
  },
  {
    id: "ee",
    code: "EE / EEE",
    name: "Electrical & Electronics Engineering",
    shortName: "Electrical (EEE)",
    tagline:
      "Power systems, power electronics, EV drivetrains, and industrial automation.",
    coreSubjects: [
      "Power Electronics & Drives",
      "Control Systems Engineering",
      "Electrical Machines & Transformers",
      "Smart Grids & Protection",
    ],
    targetRoles: [
      "Power Systems Engineer",
      "EV Powertrain Engineer",
      "Control & Automation Engineer",
      "Hardware Test Engineer",
    ],
    interviewFocus:
      "Converter topologies, stability margins, fault calculations, and PLC/SCADA logic.",
    toolsAndStandards: [
      "MATLAB / Simulink",
      "PLC / SCADA",
      "PCB & Protection",
      "BMS Diagnostics",
    ],
  },
  {
    id: "instrumentation",
    code: "ICE",
    name: "Instrumentation & Control Engineering",
    shortName: "Instrumentation & Control",
    tagline:
      "Process instrumentation, sensors & transducers, PID control loops, and industrial SCADA.",
    coreSubjects: [
      "Sensors, Transducers & Signal Conditioning",
      "Industrial Process Control & PID Tuning",
      "PLC, SCADA & DCS Automation",
      "Biomedical & Analytical Instrumentation",
    ],
    targetRoles: [
      "Control & Instrumentation Engineer",
      "Automation & SCADA Engineer",
      "Process Control Specialist",
      "Test & Calibration Engineer",
    ],
    interviewFocus:
      "4–20 mA loops, sensor calibration, PID stability, PLC ladder logic, and P&ID loop diagrams.",
    toolsAndStandards: [
      "PLC / HMI / SCADA",
      "LabVIEW & MATLAB",
      "P&ID & ISA Standards",
      "HART / Modbus / OPC-UA",
    ],
  },
  {
    id: "automation-robotics",
    code: "ARE",
    name: "Automation & Robotics Engineering",
    shortName: "Automation & Robotics",
    tagline:
      "Autonomous mobile robots, kinematics, ROS2 middleware, computer vision, and smart factories.",
    coreSubjects: [
      "Robot Kinematics & Dynamics",
      "Embedded Mechatronics & Actuators",
      "ROS2, SLAM & Sensor Fusion",
      "PLC Automation & Machine Vision",
    ],
    targetRoles: [
      "Robotics Software Engineer",
      "Industrial Automation Engineer",
      "Mechatronics Design Engineer",
      "Embedded Autonomy Developer",
    ],
    interviewFocus:
      "Inverse kinematics, PID/MPC motion control, ROS2 node latency, lidar/IMU sensor fusion, and safety interlocks.",
    toolsAndStandards: [
      "ROS2 / Gazebo",
      "C++ & Python / OpenCV",
      "PLC / Fanuc / ABB",
      "CAN Bus & EtherCAT",
    ],
  },
  {
    id: "me",
    code: "ME",
    name: "Mechanical Engineering",
    shortName: "Mechanical",
    tagline:
      "CAD/CAE simulation, manufacturing systems, thermal engineering, and product design.",
    coreSubjects: [
      "Strength of Materials & Mechanics",
      "Thermodynamics & Heat Transfer",
      "Fluid Mechanics & CFD Basics",
      "Manufacturing & GD&T",
    ],
    targetRoles: [
      "Design & CAD Engineer",
      "Manufacturing / Quality Engineer",
      "Thermal & CAE Analyst",
      "Product Development Intern",
    ],
    interviewFocus:
      "Tolerance stack-ups, failure modes, material selection, and real-world design tradeoffs.",
    toolsAndStandards: [
      "SolidWorks / CATIA",
      "ANSYS FEA",
      "GD&T (ASME Y14.5)",
      "Six Sigma / Lean",
    ],
  },
  {
    id: "ce",
    code: "CE",
    name: "Civil & Infrastructure Engineering",
    shortName: "Civil",
    tagline:
      "Structural analysis, geotechnical engineering, BIM workflows, and project delivery.",
    coreSubjects: [
      "Structural Analysis & RCC Design",
      "Geotechnical & Foundation Engg",
      "Transportation & Hydrology",
      "Construction Planning & Estimation",
    ],
    targetRoles: [
      "Structural Design Engineer",
      "BIM Coordinator",
      "Site & Project Engineer",
      "Geotechnical Analyst",
    ],
    interviewFocus:
      "Load path reasoning, code compliance, BOQ estimation, and site safety scenarios.",
    toolsAndStandards: [
      "AutoCAD & Revit BIM",
      "STAAD.Pro / ETABS",
      "IS / Eurocode Standards",
      "Primavera / MS Project",
    ],
  },
  {
    id: "che",
    code: "CHE",
    name: "Chemical & Process Engineering",
    shortName: "Chemical",
    tagline:
      "Process design, reaction kinetics, plant safety, and sustainable energy systems.",
    coreSubjects: [
      "Thermodynamics & Phase Equilibria",
      "Chemical Reaction Engineering",
      "Mass & Heat Transfer Operations",
      "Process Control & Plant Safety",
    ],
    targetRoles: [
      "Process Engineer",
      "Production & Operations Engineer",
      "Energy & Sustainability Analyst",
      "Quality Assurance Engineer",
    ],
    interviewFocus:
      "P&ID interpretation, unit operation troubleshooting, HAZOP thinking, and scale-up.",
    toolsAndStandards: [
      "Aspen Plus / HYSYS",
      "P&ID Standards",
      "HAZOP & Safety",
      "Statistical Process Control",
    ],
  },
];

const LEGACY_BRANCH_MAP: Record<string, string> = {
  "cse-it": "cse",
  ece: "entc",
};

/**
 * Returns the canonical preset ID if branchId matches a known branch or legacy alias.
 */
export function resolvePresetBranchId(branchId?: string | null): string | null {
  if (!branchId) return null;
  const trimmed = branchId.trim();
  if (!trimmed) return null;
  const mapped = LEGACY_BRANCH_MAP[trimmed] ?? trimmed;
  return ENGINEERING_BRANCHES.some((b) => b.id === mapped) ? mapped : null;
}

function makeCustomBranchCode(name: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return words
      .slice(0, 4)
      .map((w) => w[0].toUpperCase())
      .join("");
  }
  return name.trim().slice(0, 6).toUpperCase() || "ENG";
}

/**
 * Resolves any preset, legacy alias, or user-entered custom branch into a structured EngineeringBranch.
 */
export function resolveBranch(branchId?: string | null): EngineeringBranch {
  const presetId = resolvePresetBranchId(branchId);
  if (presetId) {
    return (
      ENGINEERING_BRANCHES.find((b) => b.id === presetId) ??
      ENGINEERING_BRANCHES[0]
    );
  }

  const customName = typeof branchId === "string" ? branchId.trim() : "";
  if (customName.length >= 2 && customName !== CUSTOM_BRANCH_VALUE) {
    const clean = customName.slice(0, 80);
    return {
      id: clean,
      code: makeCustomBranchCode(clean),
      name: clean,
      shortName: clean,
      tagline: `${clean} core engineering principles, domain tools, and placement readiness.`,
      coreSubjects: [
        `${clean} Fundamentals`,
        "Applied Engineering Mathematics",
        "Systems Design & Lab Execution",
        "Industry Standards & Project Testing",
      ],
      targetRoles: [
        `${clean} Engineer`,
        "Graduate Engineer Trainee",
        "Technical / Systems Analyst",
        "R&D & Design Engineer",
      ],
      interviewFocus: `Core ${clean} problem solving, practical project tradeoffs, and analytical engineering reasoning.`,
      toolsAndStandards: [
        "Domain CAD / Simulation",
        "Python / MATLAB",
        "Industry Standards",
        "Technical Documentation",
      ],
    };
  }

  return ENGINEERING_BRANCHES[0];
}
