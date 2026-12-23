export type LearningPathCategory =
  | "Foundations & Systems"
  | "Defensive & SOC"
  | "Offensive Security"
  | "Governance & Risk"
  | "Identity & PAM";

export type LearningPathLevel = "Beginner" | "Intermediate" | "Advanced";

export type LearningDomainId =
  | "linux-systems"
  | "networking"
  | "cybersecurity"
  | "ethical-hacking"
  | "soc-operations"
  | "cloud-devsecops"
  | "grc-enterprise-risk"
  | "ai-governance";

export interface LearningDomain {
  id: LearningDomainId;
  number: string;
  title: string;
  shortTitle: string;
  tagline: string;
  description: string;
  targetRoles: string[];
  featuredCourseIds: string[];
}

export interface LearningPathCourse {
  id: string;
  order: number;
  title: string;
  category: LearningPathCategory;
  level: LearningPathLevel;
  estimatedHours: number;
  formatScope: string;
  domainIds: LearningDomainId[];
  summary: string;
  highlights: string[];
  certifications: string[];
  deepCourseSlug?: string;
}

export const LEARNING_DOMAINS: LearningDomain[] = [
  {
    id: "linux-systems",
    number: "01",
    title: "Linux & Systems Administration",
    shortTitle: "Linux & Systems",
    tagline: "Core OS internals, permissions, systemd, and Active Directory.",
    description:
      "Master enterprise Linux administration, shell workflows, and Windows Active Directory identity infrastructure with hands-on VM labs.",
    targetRoles: [
      "Linux Systems Administrator",
      "Infrastructure Engineer",
      "Junior Security Analyst",
    ],
    featuredCourseIds: ["linux-fundamentals", "windows-active-directory"],
  },
  {
    id: "networking",
    number: "02",
    title: "Networking & Infrastructure",
    shortTitle: "Networking",
    tagline: "TCP/IP, routing, switching, firewalls, and packet analysis.",
    description:
      "Build deep packet-level fluency across Packet Tracer, GNS3 Clone, and multi-vendor VM labs aligned with CCST, CCNA, Network+ N10-009, JNCIA-Junos, and Palo Alto.",
    targetRoles: ["Network Security Engineer", "Infrastructure Analyst", "NOC / SOC Operator"],
    featuredCourseIds: ["networking-fundamentals"],
  },
  {
    id: "cybersecurity",
    number: "03",
    title: "Cybersecurity & Identity Security",
    shortTitle: "Identity & PAM",
    tagline: "Privileged access management, secrets rotation, and AD defense.",
    description:
      "Secure enterprise credentials, privileged vaults, and identity planes through CyberArk PAM & Secrets Security AI simulators and Active Directory hardening.",
    targetRoles: ["IAM / PAM Engineer", "CyberArk Administrator", "Identity Security Specialist"],
    featuredCourseIds: ["cyberark-pam-ai", "windows-active-directory"],
  },
  {
    id: "ethical-hacking",
    number: "04",
    title: "Ethical Hacking & Offensive Security",
    shortTitle: "Ethical Hacking",
    tagline: "Authorized reconnaissance, exploitation, and AI-assisted VAPT.",
    description:
      "Progress from Ethical Hacking Foundation practical rooms to the 20-module CEH v13 AI academy on an isolated Kali Linux range.",
    targetRoles: ["Ethical Hacker", "Penetration Tester", "Vulnerability Analyst"],
    featuredCourseIds: ["ethical-hacking-foundation", "ceh-v13-ai"],
  },
  {
    id: "soc-operations",
    number: "05",
    title: "SOC Operations & Incident Response",
    shortTitle: "SOC & SIEM",
    tagline: "Alert triage, Triad Labs, hardening, and SIEM log correlation.",
    description:
      "Train inside a 12-module SOC Academy connected to CEH & GRC workflows, backed by 36 Triad Labs, Security Operations hardening, and SIEM Log Analysis.",
    targetRoles: ["SOC Analyst (Tier 1 / Tier 2)", "Incident Responder", "SIEM Engineer"],
    featuredCourseIds: ["soc-analyst-foundation", "security-operations", "siem-log-analysis"],
  },
  {
    id: "cloud-devsecops",
    number: "06",
    title: "Cloud & DevSecOps",
    shortTitle: "Cloud & DevSecOps",
    tagline: "Cloud workload hardening, secrets security, and CI/CD telemetry.",
    description:
      "Bridge infrastructure fundamentals, privileged secrets management, and security operations telemetry across modern cloud and DevSecOps pipelines.",
    targetRoles: ["Cloud Security Engineer", "DevSecOps Engineer", "Platform Security Specialist"],
    featuredCourseIds: ["cyberark-pam-ai", "security-operations", "linux-fundamentals"],
  },
  {
    id: "grc-enterprise-risk",
    number: "07",
    title: "GRC & Enterprise Risk",
    shortTitle: "GRC & Risk",
    tagline: "Governance frameworks, risk registers, audits, and compliance ops.",
    description:
      "Operate enterprise Governance, Risk, and Compliance workflows through 14 structured modules and interactive CyberBodha Console simulators.",
    targetRoles: ["GRC Analyst", "Information Security Auditor", "Risk & Compliance Manager"],
    featuredCourseIds: ["grc-ai-mastery", "soc-analyst-foundation"],
  },
  {
    id: "ai-governance",
    number: "08",
    title: "AI Governance & Responsible AI",
    shortTitle: "AI Governance",
    tagline: "AI risk controls, model governance, and AI-enabled defense.",
    description:
      "Apply responsible AI governance, compliance automation, and AI-assisted security operations across GRC Mastery, CEH v13 AI, and PAM AI tracks.",
    targetRoles: ["AI Governance Lead", "AI Risk & Compliance Specialist", "Security Architect"],
    featuredCourseIds: ["grc-ai-mastery", "ceh-v13-ai", "cyberark-pam-ai"],
  },
];

export const LEARNING_PATH_COURSES: LearningPathCourse[] = [
  {
    id: "linux-fundamentals",
    order: 1,
    title: "Linux Fundamentals",
    category: "Foundations & Systems",
    level: "Beginner",
    estimatedHours: 60,
    formatScope: "Source Slides + VM Labs (Modules 00–02 · 116 slides)",
    domainIds: ["linux-systems", "cloud-devsecops"],
    summary:
      "Comprehensive Linux system administration foundation covering shell mastery, permissions, process control, networking utilities, and service hardening across 116 structured slides and VM labs.",
    highlights: [
      "Modules 00–02 structured progression (116 source slides)",
      "Hands-on Linux VM labs for filesystem, permissions, and systemd",
      "Essential CLI diagnostics for SOC and offensive security workflows",
    ],
    certifications: ["CompTIA Linux+ Readiness", "LFCS Foundation"],
    deepCourseSlug: "linux-networking-cybersecurity",
  },
  {
    id: "networking-fundamentals",
    order: 2,
    title: "Networking Fundamentals",
    category: "Foundations & Systems",
    level: "Beginner",
    estimatedHours: 60,
    formatScope:
      "Source Slides + Packet Tracer / GNS3 Clone / VM Labs (Modules 00–01 · 39 slides · CCST / CCNA / Network+ N10-009 / JNCIA-Junos / Palo Alto)",
    domainIds: ["networking"],
    summary:
      "Deep networking architecture and packet-level troubleshooting built with Packet Tracer, GNS3 Clone topologies, and multi-vendor firewall/router VM labs.",
    highlights: [
      "Modules 00–01 source slides (39 slides) with multi-topology labs",
      "Packet Tracer, GNS3 Clone, and live VM routing/switching exercises",
      "Cross-vendor alignment: Cisco, CompTIA, Juniper, and Palo Alto",
    ],
    certifications: ["CCST Networking", "CCNA", "Network+ N10-009", "JNCIA-Junos", "Palo Alto"],
    deepCourseSlug: "linux-networking-cybersecurity",
  },
  {
    id: "windows-active-directory",
    order: 3,
    title: "Windows and Active Directory",
    category: "Foundations & Systems",
    level: "Intermediate",
    estimatedHours: 20,
    formatScope: "Rooms + Multi-VM AD Roadmap (2 module blocks)",
    domainIds: ["linux-systems", "cybersecurity"],
    summary:
      "Enterprise Windows Server and Active Directory administration, GPOs, Kerberos authentication, and multi-VM domain controller security.",
    highlights: [
      "2 structured module blocks with guided practical rooms",
      "Multi-VM Active Directory lab roadmap for domain administration",
      "Kerberos, LDAP, Group Policy, and identity attack-surface defense",
    ],
    certifications: ["Enterprise AD Operations"],
  },
  {
    id: "soc-analyst-foundation",
    order: 4,
    title: "SOC Operations & Incident Response (Connected to CEH & GRC)",
    category: "Defensive & SOC",
    level: "Intermediate",
    estimatedHours: 26,
    formatScope: "12-Module Academy + Triad Labs (36 labs + Room 04)",
    domainIds: ["soc-operations", "grc-enterprise-risk"],
    summary:
      "End-to-end 12-module SOC Operations & Incident Response academy bridging defensive alert triage with offensive CEH telemetry and GRC escalation workflows.",
    highlights: [
      "12-module academy connected to CEH & GRC operational playbooks",
      "36 Triad Labs plus Room 04 full-shift incident response simulation",
      "MITRE ATT&CK triage, containment, and compliance reporting",
    ],
    certifications: ["SOC Tier 1 / Tier 2 Readiness"],
    deepCourseSlug: "soc-analyst-professional",
  },
  {
    id: "security-operations",
    order: 5,
    title: "Security Operations",
    category: "Defensive & SOC",
    level: "Intermediate",
    estimatedHours: 16,
    formatScope: "Practical Rooms + Hardening Labs (2 module blocks)",
    domainIds: ["soc-operations", "cloud-devsecops"],
    summary:
      "Operational defense, endpoint and server hardening, baseline verification, and continuous security monitoring across practical rooms.",
    highlights: [
      "2 module blocks focused on blue-team operational hygiene",
      "System and service hardening labs with verification checks",
      "Incident containment and remediation workflows",
    ],
    certifications: ["Blue Team Operations"],
    deepCourseSlug: "soc-analyst-professional",
  },
  {
    id: "siem-log-analysis",
    order: 6,
    title: "SIEM and Log Analysis",
    category: "Defensive & SOC",
    level: "Advanced",
    estimatedHours: 15,
    formatScope: "Practical Rooms + Log Lab (2 module blocks)",
    domainIds: ["soc-operations"],
    summary:
      "Advanced log ingestion, correlation rule engineering, threat hunting queries, and forensic timeline reconstruction inside live SIEM log labs.",
    highlights: [
      "2 advanced module blocks with dedicated SIEM Log Lab",
      "Multi-source event correlation across Windows, Linux, and firewalls",
      "Detection rule tuning and false-positive reduction",
    ],
    certifications: ["SIEM Engineering & Detection"],
    deepCourseSlug: "siem-engineering-operations",
  },
  {
    id: "ethical-hacking-foundation",
    order: 7,
    title: "Ethical Hacking Foundation",
    category: "Offensive Security",
    level: "Intermediate",
    estimatedHours: 18,
    formatScope: "Practical Rooms + Lab VMs (2 module blocks)",
    domainIds: ["ethical-hacking"],
    summary:
      "Structured offensive security foundation covering authorized reconnaissance, enumeration, vulnerability validation, and exploitation inside isolated Lab VMs.",
    highlights: [
      "2 practical module blocks with dedicated target Lab VMs",
      "Network scanning, service enumeration, and web security basics",
      "Clean bridge into full CEH v13 AI certification prep",
    ],
    certifications: ["Junior VAPT Readiness"],
    deepCourseSlug: "vapt-professional",
  },
  {
    id: "ceh-v13-ai",
    order: 8,
    title: "CEH v13 AI — Ethical Hacking with AI",
    category: "Offensive Security",
    level: "Intermediate",
    estimatedHours: 28,
    formatScope: "20-Module Academy + Kali Range (EC-Council CEH v13 · 312-50)",
    domainIds: ["ethical-hacking", "ai-governance"],
    summary:
      "Complete 20-module EC-Council CEH v13 (312-50) aligned curriculum integrating AI-assisted offensive security techniques with a live Kali Linux cyber range.",
    highlights: [
      "All 20 official CEH v13 modules aligned to exam blueprint 312-50",
      "Dedicated Kali Range labs for reconnaissance, web, cloud, and AD",
      "AI-augmented enumeration, payload analysis, and reporting",
    ],
    certifications: ["EC-Council CEH v13 (312-50)"],
    deepCourseSlug: "ceh-v13-ai-ethical-hacking",
  },
  {
    id: "grc-ai-mastery",
    order: 9,
    title: "GRC Mastery — Governance, Risk & Compliance with AI",
    category: "Governance & Risk",
    level: "Intermediate",
    estimatedHours: 24,
    formatScope: "14-Module Academy + Simulators (incl. CyberBodha Console for Module 01)",
    domainIds: ["grc-enterprise-risk", "ai-governance"],
    summary:
      "14-module Governance, Risk & Compliance academy combining enterprise frameworks, risk quantification, and AI governance with interactive CyberBodha Console simulators.",
    highlights: [
      "14 structured GRC & AI Governance modules",
      "Interactive simulators including CyberBodha Console for Module 01",
      "ISO 27001, NIST CSF/RMF, SOC 2, and Responsible AI controls",
    ],
    certifications: ["Enterprise GRC & AI Governance"],
  },
  {
    id: "cyberark-pam-ai",
    order: 10,
    title: "CyberArk PAM & Secrets Security AI",
    category: "Identity & PAM",
    level: "Intermediate",
    estimatedHours: 26,
    formatScope: "12-Module Academy + Simulators (CyberArk Defender / Sentry / Guardian)",
    domainIds: ["cybersecurity", "cloud-devsecops", "ai-governance"],
    summary:
      "12-module Privileged Access Management and Secrets Security academy with interactive CyberArk Defender, Sentry, and Guardian certification simulators.",
    highlights: [
      "12-module academy covering Vault, CPM, PVWA, PSM, and Secrets Manager",
      "Interactive simulators aligned to Defender, Sentry, and Guardian tracks",
      "AI-assisted anomaly detection for privileged sessions and credential rotation",
    ],
    certifications: ["CyberArk Defender", "CyberArk Sentry", "CyberArk Guardian"],
  },
];

export const LEARNING_PATH_CATEGORIES: LearningPathCategory[] = [
  "Foundations & Systems",
  "Defensive & SOC",
  "Offensive Security",
  "Governance & Risk",
  "Identity & PAM",
];

export function getLearningPathCourseById(id: string): LearningPathCourse | undefined {
  return LEARNING_PATH_COURSES.find((c) => c.id === id);
}

export function getLearningPathsByDomain(domainId: LearningDomainId): LearningPathCourse[] {
  return LEARNING_PATH_COURSES.filter((c) => c.domainIds.includes(domainId));
}

export function getTotalLearningHours(): number {
  return LEARNING_PATH_COURSES.reduce((sum, c) => sum + c.estimatedHours, 0);
}
