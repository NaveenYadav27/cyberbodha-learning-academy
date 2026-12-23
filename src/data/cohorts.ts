export interface CohortCourseItem {
  id: string;
  title: string;
  monthLabel: string;
  skillCount: number;
  summary: string;
  skills: string[];
  project: string;
  accentColor: string;
  feeLabel?: string;
  deepLinkPathId?: string;
}

export interface CohortWeekPlan {
  week: number;
  month: 1 | 2 | 3 | 4;
  fundamentalTopic: string;
  securityThemeTopic: string;
  labDeliverable: string;
}

export interface CohortBatch {
  id: string;
  name: string;
  startDate: string;
  schedule: string;
  duration: string;
  seatsTotal: number;
  seatsRemaining: number;
  status: "Open for Applications" | "Filling Fast" | "Upcoming";
  fundamentalsFeeInr: number;
  coreWithSpecialisationFeeInr: number;
  specialisations: Array<
    "SOC Analyst (EC-Council CSA)" | "Ethical Hacker (CEH v13 AI)" | "Penetration Tester (INE eJPT)"
  >;
}

export const MANDATORY_FUNDAMENTALS: CohortCourseItem[] = [
  {
    id: "linux",
    title: "Linux",
    monthLabel: "Month 1 · 5 skills",
    skillCount: 5,
    summary: "Servers, logs, permissions and processes.",
    skills: [
      "Boot process and systemd",
      "Filesystems, LVM and mounts",
      "Users, permissions and sudo",
      "Packages, services and logs",
      "SSH and hardening",
    ],
    project: "Hardened Linux server with automated log summary",
    accentColor: "#e11d48",
    deepLinkPathId: "linux-fundamentals",
  },
  {
    id: "networking",
    title: "Networking",
    monthLabel: "Month 2 · 5 skills",
    skillCount: 5,
    summary: "Understand traffic, protocols and network attacks.",
    skills: [
      "OSI and TCP/IP",
      "Subnetting and VLSM",
      "VLANs, routing and NAT",
      "DNS, DHCP and VPN",
      "Firewalls and troubleshooting",
    ],
    project: "Capture and explain network traffic",
    accentColor: "#06b6d4",
    deepLinkPathId: "networking-fundamentals",
  },
  {
    id: "windows-server",
    title: "Windows Server",
    monthLabel: "Month 3 · 5 skills",
    skillCount: 5,
    summary: "Active Directory, authentication and identities.",
    skills: [
      "AD domains and Group Policy",
      "Kerberos and NTLM",
      "NTFS and share permissions",
      "PowerShell",
      "Patching, backup and event logs",
    ],
    project: "Enterprise domain with DNS, DHCP and GPO",
    accentColor: "#0284c7",
    deepLinkPathId: "windows-active-directory",
  },
];

export const SECURITY_THEMES: CohortCourseItem[] = [
  {
    id: "security-foundations-risk",
    title: "Security Foundations and Risk",
    monthLabel: "Month 1 · 3 skills",
    skillCount: 3,
    summary: "Assets, threats, vulnerabilities and how to treat risk.",
    skills: [
      "CIA triad, IAAA and security posture",
      "Risk treatment and risk registers",
      "AI and the changing threat landscape",
    ],
    project: "Lab: rank risks and build a risk register",
    accentColor: "#6366f1",
    deepLinkPathId: "grc-ai-mastery",
  },
  {
    id: "cryptography",
    title: "Cryptography",
    monthLabel: "Month 2 · 3 skills",
    skillCount: 3,
    summary: "Protect data with encryption, hashing and certificates.",
    skills: [
      "Symmetric and asymmetric encryption",
      "Hashing, salting and signatures",
      "Certificates, PKI and TLS",
    ],
    project: "Lab: CyberChef and SSL Labs",
    accentColor: "#6366f1",
  },
  {
    id: "cyber-attacks-mitre",
    title: "Cyber Attacks and MITRE ATT&CK",
    monthLabel: "Month 3 · 3 skills",
    skillCount: 3,
    summary: "How attackers work and the evidence they leave.",
    skills: [
      "Malware, phishing and APTs",
      "Tactics, techniques and procedures",
      "Indicators of compromise",
    ],
    project: "Lab: map a threat group to ATT&CK",
    accentColor: "#6366f1",
    deepLinkPathId: "soc-analyst-foundation",
  },
];

export const SPECIALISATIONS: CohortCourseItem[] = [
  {
    id: "soc-analyst-csa",
    title: "SOC Analyst (EC-Council CSA)",
    monthLabel: "Month 4 · 4 skills · ₹15,000",
    skillCount: 4,
    summary: "Monitor, investigate and escalate with Wazuh, Sysmon and Wireshark.",
    skills: [
      "SIEM search and correlation",
      "Alert triage",
      "Detection rules, Sigma and ATT&CK",
      "Incident response",
    ],
    project: "Enterprise SOC investigation",
    accentColor: "#d97706",
    feeLabel: "₹15,000 (or ₹30,000 full core)",
    deepLinkPathId: "soc-analyst-foundation",
  },
  {
    id: "ethical-hacker-ceh-v13",
    title: "Ethical Hacker (CEH v13 AI)",
    monthLabel: "Month 4 · 4 skills · ₹15,000",
    skillCount: 4,
    summary:
      "A 20-module sequence with AI integration, using Kali, Nmap, Burp Suite and Metasploit.",
    skills: [
      "Reconnaissance and scanning",
      "System and web hacking",
      "Wireless, mobile and cloud",
      "AI-assisted testing with verification",
    ],
    project: "Authorised security assessment",
    accentColor: "#db2777",
    feeLabel: "₹15,000 (or ₹30,000 full core)",
    deepLinkPathId: "ceh-v13-ai",
  },
  {
    id: "penetration-tester-ejpt",
    title: "Penetration Tester (INE eJPT)",
    monthLabel: "Month 4 · 4 skills · ₹15,000",
    skillCount: 4,
    summary: "Discover, enumerate, validate and report.",
    skills: [
      "Scope and rules of engagement",
      "Discovery and enumeration",
      "Controlled exploitation",
      "Reporting",
    ],
    project: "Junior penetration-testing engagement",
    accentColor: "#be123c",
    feeLabel: "₹15,000 (or ₹30,000 full core)",
    deepLinkPathId: "ethical-hacking-foundation",
  },
];

export const OPTIONAL_COURSES: CohortCourseItem[] = [
  {
    id: "databases",
    title: "Databases",
    monthLabel: "Add-on · 4 skills · ₹5,000",
    skillCount: 4,
    summary: "Protect sensitive data and access.",
    skills: [
      "SQL and relational design",
      "Roles and privileges",
      "Backup and recovery",
      "Encryption and SQL injection",
    ],
    project: "Least-privilege database with backup and restore",
    accentColor: "#64748b",
    feeLabel: "₹5,000",
  },
  {
    id: "applications",
    title: "Applications",
    monthLabel: "Add-on · 4 skills · ₹5,000",
    skillCount: 4,
    summary: "Find and understand application vulnerabilities.",
    skills: ["HTTP, sessions and tokens", "REST APIs", "Authentication and MFA", "OWASP Top 10"],
    project: "Deploy a login app and trace one request",
    accentColor: "#64748b",
    feeLabel: "₹5,000",
  },
  {
    id: "scripting",
    title: "Scripting",
    monthLabel: "Add-on · 4 skills · ₹5,000",
    skillCount: 4,
    summary: "Automate analysis and repetitive tasks.",
    skills: [
      "Python fundamentals",
      "Files, JSON and regex",
      "APIs and requests",
      "Bash pipes and loops",
    ],
    project: "Threat-feed retrieval and filtering script",
    accentColor: "#64748b",
    feeLabel: "₹5,000",
  },
  {
    id: "virtualisation",
    title: "Virtualisation",
    monthLabel: "Add-on · 4 skills · ₹5,000",
    skillCount: 4,
    summary: "Build safe labs and isolated infrastructure.",
    skills: [
      "Hypervisors and VM lifecycle",
      "Snapshots and templates",
      "Virtual networking",
      "Isolated lab design",
    ],
    project: "Three-VM attack-and-defend lab",
    accentColor: "#64748b",
    feeLabel: "₹5,000",
  },
  {
    id: "devops",
    title: "DevOps",
    monthLabel: "Add-on · 4 skills · ₹5,000",
    skillCount: 4,
    summary: "Secure software delivery and containers.",
    skills: [
      "Git and CI/CD",
      "Containers and Kubernetes",
      "Infrastructure as code",
      "Secrets and image scanning",
    ],
    project: "Containerised app through a CI/CD pipeline",
    accentColor: "#10b981",
    feeLabel: "₹5,000",
  },
  {
    id: "cloud-fundamentals",
    title: "Cloud Fundamentals",
    monthLabel: "Add-on · 4 skills · ₹5,000",
    skillCount: 4,
    summary: "Secure cloud identities and configuration.",
    skills: [
      "IaaS, PaaS and SaaS",
      "Shared responsibility",
      "IAM and encryption",
      "Cloud networking and logs",
    ],
    project: "Static site secured with least-privilege IAM",
    accentColor: "#10b981",
    feeLabel: "₹5,000",
  },
  {
    id: "ai-fundamentals",
    title: "AI Fundamentals",
    monthLabel: "Add-on · 4 skills · ₹5,000",
    skillCount: 4,
    summary: "Use AI responsibly and understand AI threats.",
    skills: [
      "Machine learning basics",
      "LLMs and prompts",
      "Responsible AI",
      "Prompt injection and data leakage",
    ],
    project: "Prompt checklist and prompt-injection test",
    accentColor: "#8b5cf6",
    feeLabel: "₹5,000",
  },
];

export const COHORT_16_WEEK_PLAN: CohortWeekPlan[] = [
  {
    week: 1,
    month: 1,
    fundamentalTopic: "Linux boot process & systemd",
    securityThemeTopic: "CIA triad, IAAA & security posture",
    labDeliverable: "Service inspection & posture baseline",
  },
  {
    week: 2,
    month: 1,
    fundamentalTopic: "Filesystems, LVM & mounts",
    securityThemeTopic: "Asset classification & threat modeling",
    labDeliverable: "Storage partitioning & asset inventory",
  },
  {
    week: 3,
    month: 1,
    fundamentalTopic: "Users, permissions, sudo & logs",
    securityThemeTopic: "Risk treatment & risk registers",
    labDeliverable: "Lab: rank risks and build a risk register",
  },
  {
    week: 4,
    month: 1,
    fundamentalTopic: "SSH, packages & server hardening",
    securityThemeTopic: "AI & changing threat landscape",
    labDeliverable: "Project: Hardened Linux server with automated log summary",
  },
  {
    week: 5,
    month: 2,
    fundamentalTopic: "OSI model & TCP/IP fundamentals",
    securityThemeTopic: "Symmetric & asymmetric encryption",
    labDeliverable: "Packet header inspection & cipher lab",
  },
  {
    week: 6,
    month: 2,
    fundamentalTopic: "Subnetting & VLSM design",
    securityThemeTopic: "Hashing, salting & digital signatures",
    labDeliverable: "Multi-subnet design & CyberChef hashing",
  },
  {
    week: 7,
    month: 2,
    fundamentalTopic: "VLANs, routing & NAT",
    securityThemeTopic: "Certificates, PKI & TLS handshakes",
    labDeliverable: "Lab: CyberChef and SSL Labs inspection",
  },
  {
    week: 8,
    month: 2,
    fundamentalTopic: "DNS, DHCP, VPN & firewalls",
    securityThemeTopic: "Encrypted transport & firewall policy",
    labDeliverable: "Project: Capture and explain network traffic",
  },
  {
    week: 9,
    month: 3,
    fundamentalTopic: "AD domains & Group Policy (GPO)",
    securityThemeTopic: "Malware, phishing & APT lifecycle",
    labDeliverable: "Domain controller & GPO baseline",
  },
  {
    week: 10,
    month: 3,
    fundamentalTopic: "Kerberos, NTLM & authentication",
    securityThemeTopic: "Tactics, techniques & procedures (TTPs)",
    labDeliverable: "Auth telemetry & Kerberos ticket analysis",
  },
  {
    week: 11,
    month: 3,
    fundamentalTopic: "NTFS, share permissions & PowerShell",
    securityThemeTopic: "Indicators of compromise (IoCs)",
    labDeliverable: "Lab: map a threat group to ATT&CK",
  },
  {
    week: 12,
    month: 3,
    fundamentalTopic: "Patching, backup & Windows event logs",
    securityThemeTopic: "Attack-evidence correlation",
    labDeliverable: "Project: Enterprise domain with DNS, DHCP and GPO",
  },
  {
    week: 13,
    month: 4,
    fundamentalTopic: "Specialisation Track · Week 1",
    securityThemeTopic: "CSA / CEH v13 AI / eJPT core workflows",
    labDeliverable: "Batch-specific range environment setup",
  },
  {
    week: 14,
    month: 4,
    fundamentalTopic: "Specialisation Track · Week 2",
    securityThemeTopic: "Detection / Exploitation / Enumeration",
    labDeliverable: "Guided specialisation lab scenarios",
  },
  {
    week: 15,
    month: 4,
    fundamentalTopic: "Specialisation Track · Week 3",
    securityThemeTopic: "Response / AI-assisted VAPT / Pivoting",
    labDeliverable: "Unassisted shift / engagement practice",
  },
  {
    week: 16,
    month: 4,
    fundamentalTopic: "Specialisation Capstone & Assessment",
    securityThemeTopic: "Portfolio review & competency sign-off",
    labDeliverable: "Final specialisation project & report",
  },
];

export const UPCOMING_COHORTS: CohortBatch[] = [
  {
    id: "cohort-2027-jan-weekday",
    name: "January 2027 Core Cohort (Weekday Track)",
    startDate: "2027-01-11",
    schedule: "Mon–Fri · 19:00–20:30 IST (120h instructor-led + ~200h labs)",
    duration: "16 Weeks (4 Months)",
    seatsTotal: 30,
    seatsRemaining: 12,
    status: "Open for Applications",
    fundamentalsFeeInr: 15000,
    coreWithSpecialisationFeeInr: 30000,
    specialisations: [
      "SOC Analyst (EC-Council CSA)",
      "Ethical Hacker (CEH v13 AI)",
      "Penetration Tester (INE eJPT)",
    ],
  },
  {
    id: "cohort-2027-feb-morning",
    name: "February 2027 Core Cohort (Morning Track)",
    startDate: "2027-02-08",
    schedule: "Mon–Fri · 08:00–09:30 IST (120h instructor-led + ~200h labs)",
    duration: "16 Weeks (4 Months)",
    seatsTotal: 30,
    seatsRemaining: 24,
    status: "Upcoming",
    fundamentalsFeeInr: 15000,
    coreWithSpecialisationFeeInr: 30000,
    specialisations: [
      "SOC Analyst (EC-Council CSA)",
      "Ethical Hacker (CEH v13 AI)",
      "Penetration Tester (INE eJPT)",
    ],
  },
];

export function getCohortById(id: string): CohortBatch | undefined {
  return UPCOMING_COHORTS.find((c) => c.id === id);
}
