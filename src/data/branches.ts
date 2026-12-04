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

export const ENGINEERING_BRANCHES: EngineeringBranch[] = [
  {
    id: "cse-it",
    code: "CSE / IT",
    name: "Computer Science & Information Technology",
    shortName: "Computer Science",
    tagline: "Software engineering, distributed systems, algorithms, and cloud-native roles.",
    coreSubjects: [
      "Data Structures & Algorithms",
      "Operating Systems & Concurrency",
      "Database Management Systems",
      "Computer Networks & System Design",
    ],
    targetRoles: [
      "Software Development Engineer",
      "Full-Stack Engineer",
      "Backend / Cloud Engineer",
      "DevOps & SRE Intern",
    ],
    interviewFocus: "Live DSA problem-solving, clean API design, and scalable architecture defense.",
    toolsAndStandards: ["Git & CI/CD", "SQL / PostgreSQL", "REST & GraphQL", "Docker & Cloud"],
  },
  {
    id: "ai-ds",
    code: "AI & DS",
    name: "Artificial Intelligence & Data Science",
    shortName: "AI & Data Science",
    tagline: "Applied machine learning, statistical modeling, data pipelines, and MLOps.",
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
    interviewFocus: "Feature engineering tradeoffs, model diagnostics, SQL analytics, and case studies.",
    toolsAndStandards: ["Python & PyTorch", "SQL & Spark", "Experiment Tracking", "Vector Retrieval"],
  },
  {
    id: "ece",
    code: "ECE",
    name: "Electronics & Communication Engineering",
    shortName: "Electronics (ECE)",
    tagline: "VLSI design, embedded firmware, signal processing, and hardware-software co-design.",
    coreSubjects: [
      "Digital Logic & VLSI Design",
      "Microcontrollers & Embedded C",
      "Analog Circuits & Signals",
      "Communication Systems & RF",
    ],
    targetRoles: [
      "Embedded Systems Engineer",
      "RTL / VLSI Design Engineer",
      "Verification Engineer",
      "IoT Firmware Developer",
    ],
    interviewFocus: "Timing analysis, finite state machines, register-level C, and protocol debugging.",
    toolsAndStandards: ["Verilog / SystemVerilog", "ARM & RTOS", "SPICE / Timing Tools", "SPI / I2C / UART"],
  },
  {
    id: "ee",
    code: "EE / EEE",
    name: "Electrical & Electronics Engineering",
    shortName: "Electrical (EEE)",
    tagline: "Power systems, power electronics, EV drivetrains, and industrial automation.",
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
    interviewFocus: "Converter topologies, stability margins, fault calculations, and PLC/SCADA logic.",
    toolsAndStandards: ["MATLAB / Simulink", "PLC / SCADA", "PCB & Protection", "BMS Diagnostics"],
  },
  {
    id: "me",
    code: "ME",
    name: "Mechanical Engineering",
    shortName: "Mechanical",
    tagline: "CAD/CAE simulation, manufacturing systems, thermal engineering, and robotics.",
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
      "Robotics / Mechatronics Intern",
    ],
    interviewFocus: "Tolerance stack-ups, failure modes, material selection, and real-world design tradeoffs.",
    toolsAndStandards: ["SolidWorks / CATIA", "ANSYS FEA", "GD&T (ASME Y14.5)", "Six Sigma / Lean"],
  },
  {
    id: "ce",
    code: "CE",
    name: "Civil & Infrastructure Engineering",
    shortName: "Civil",
    tagline: "Structural analysis, geotechnical engineering, BIM workflows, and project delivery.",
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
    interviewFocus: "Load path reasoning, code compliance, BOQ estimation, and site safety scenarios.",
    toolsAndStandards: ["AutoCAD & Revit BIM", "STAAD.Pro / ETABS", "IS / Eurocode Standards", "Primavera / MS Project"],
  },
  {
    id: "che",
    code: "CHE",
    name: "Chemical & Process Engineering",
    shortName: "Chemical",
    tagline: "Process design, reaction kinetics, plant safety, and sustainable energy systems.",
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
    interviewFocus: "P&ID interpretation, unit operation troubleshooting, HAZOP thinking, and scale-up.",
    toolsAndStandards: ["Aspen Plus / HYSYS", "P&ID Standards", "HAZOP & Safety", "Statistical Process Control"],
  },
];
