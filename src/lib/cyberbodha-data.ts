import {
  Activity,
  BookOpen,
  BriefcaseBusiness,
  ChartNoAxesColumnIncreasing,
  ClipboardCheck,
  FileBadge,
  Gauge,
  GraduationCap,
  Layers3,
  Network,
  Settings2,
  ShieldCheck,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

export type PortalRole = "student" | "instructor" | "admin";

type NavigationItem = { label: string; icon: LucideIcon; to: string };

export const portalNavigation: Record<PortalRole, NavigationItem[]> = {
  student: [
    { label: "Dashboard", icon: Gauge, to: "/student" },
    { label: "My learning", icon: BookOpen, to: "/student" },
    { label: "My courses", icon: Layers3, to: "/student" },
    { label: "Virtual labs", icon: Network, to: "/student" },
    { label: "Cyber range", icon: ShieldCheck, to: "/student" },
    { label: "Assessments", icon: ClipboardCheck, to: "/student" },
    { label: "Examinations", icon: ClipboardCheck, to: "/student" },
    { label: "Certificates", icon: FileBadge, to: "/student" },
    { label: "Achievements", icon: Activity, to: "/student" },
    { label: "Analytics", icon: ChartNoAxesColumnIncreasing, to: "/student" },
  ],
  instructor: [
    { label: "Dashboard", icon: Gauge, to: "/instructor" },
    { label: "Courses", icon: BookOpen, to: "/instructor" },
    { label: "Curriculum", icon: Layers3, to: "/instructor" },
    { label: "Lessons", icon: GraduationCap, to: "/instructor" },
    { label: "Labs", icon: Network, to: "/instructor" },
    { label: "Assessments", icon: ClipboardCheck, to: "/instructor" },
    { label: "Students", icon: UsersRound, to: "/instructor" },
    { label: "Batches", icon: BriefcaseBusiness, to: "/instructor" },
    { label: "Assignments", icon: FileBadge, to: "/instructor" },
    { label: "Reports", icon: ChartNoAxesColumnIncreasing, to: "/instructor" },
  ],
  admin: [
    { label: "Dashboard", icon: Gauge, to: "/admin" },
    { label: "Users", icon: UsersRound, to: "/admin" },
    { label: "Courses", icon: BookOpen, to: "/admin" },
    { label: "Enrollments", icon: GraduationCap, to: "/admin" },
    { label: "Instructors", icon: UsersRound, to: "/admin" },
    { label: "Organizations", icon: BriefcaseBusiness, to: "/admin" },
    { label: "Assessments", icon: ClipboardCheck, to: "/admin" },
    { label: "Certificates", icon: FileBadge, to: "/admin" },
    { label: "Analytics", icon: ChartNoAxesColumnIncreasing, to: "/admin" },
    { label: "Settings", icon: Settings2, to: "/admin" },
  ],
};

export const publicNavigation = [
  { label: "Programs", to: "/#programs" },
  { label: "Course catalog", to: "/#catalog" },
  { label: "Cyber range", to: "/#cyber-range" },
  { label: "Corporate training", to: "/#training" },
  { label: "University programs", to: "/#universities" },
  { label: "About", to: "/#about" },
  { label: "Contact", to: "/#contact" },
];

export const dashboardData = {
  student: {
    role: "Student portal" as const,
    title: "Your cohort, in motion.",
    greeting: "Good morning, Alex",
    subheading: "January 2027 Core Cohort · Week 3 of 16 (Month 1: Linux & Security Foundations).",
    stats: [
      {
        label: "Cohort progress",
        value: "Week 3 / 16",
        detail: "Month 1 · Linux + Risk",
        icon: Activity,
      },
      {
        label: "Lab completions",
        value: "14 / 16",
        detail: "Hardened Linux server project due",
        icon: Network,
      },
      {
        label: "Specialisation",
        value: "CSA",
        detail: "Month 4 batch · Pending selection lock",
        icon: BookOpen,
      },
    ],
    focusTitle: "Current cohort week",
    focusName: "Week 03: Users, permissions, sudo & risk registers",
    focusMeta: "Month 1 · Linux + Security Foundations and Risk",
    progress: 19,
    nextTitle: "Up next in your cohort",
    nextName: "Project: Hardened Linux server with automated log summary",
    nextMeta: "Week 04 deliverable · 200h lab track",
    roster: [
      {
        title: "Linux server hardening lab",
        kind: "Month 1 · Fundamental",
        value: "In progress",
        accent: "cyan",
      },
      {
        title: "Rank risks & build a risk register",
        kind: "Month 1 · Security theme",
        value: "Due Friday",
        accent: "red",
      },
      {
        title: "Practice library: CyberArk & GRC simulators",
        kind: "Practice library",
        value: "Optional self-paced",
        accent: "green",
      },
    ],
  },
  instructor: {
    role: "Instructor portal" as const,
    title: "Lead your cohort.",
    greeting: "Good morning, Morgan",
    subheading:
      "January 2027 Core Cohort · Attendance, lab sign-offs, and 4-level competency marking.",
    stats: [
      {
        label: "Cohort learners",
        value: "28",
        detail: "94% attendance this week",
        icon: UsersRound,
      },
      {
        label: "Current block",
        value: "Month 1",
        detail: "Linux + Security Foundations",
        icon: BookOpen,
      },
      {
        label: "To mark",
        value: "11",
        detail: "Projects awaiting competency review",
        icon: ClipboardCheck,
      },
    ],
    focusTitle: "Your next live session",
    focusName: "January 2027 Core Cohort · Week 03 Lab Review",
    focusMeta: "Today, 19:00 IST · Live attendance & walkthrough",
    progress: 64,
    nextTitle: "Needs marking",
    nextName: "Risk register & Linux permissions portfolio",
    nextMeta: "11 submissions · 4 competency levels",
    roster: [
      {
        title: "Session attendance · Week 03",
        kind: "Attendance",
        value: "26 / 28 present",
        accent: "cyan",
      },
      {
        title: "Competency marking queue",
        kind: "Marking",
        value: "11 portfolios pending",
        accent: "red",
      },
      {
        title: "Month 4 batch allocation (CSA / CEH / eJPT)",
        kind: "Specialisation",
        value: "Review preferences",
        accent: "green",
      },
    ],
  },
  admin: {
    role: "Administration" as const,
    title: "Learning at a glance.",
    greeting: "Welcome back, Jordan",
    subheading: "A clear view of your learning organization and the work ahead.",
    stats: [
      { label: "Active learners", value: "2,486", detail: "+8.4% this month", icon: UsersRound },
      {
        label: "Published courses",
        value: "42",
        detail: "Across 7 learning paths",
        icon: BookOpen,
      },
      { label: "Certifications earned", value: "318", detail: "This quarter", icon: FileBadge },
    ],
    focusTitle: "Organization health",
    focusName: "Skills growth is on track",
    focusMeta: "Learner engagement · Updated today",
    progress: 82,
    nextTitle: "Review queue",
    nextName: "New instructor applications",
    nextMeta: "4 applications · 2 need review",
    roster: [
      {
        title: "Enterprise security foundation",
        kind: "Learning path",
        value: "612 active learners",
        accent: "cyan",
      },
      {
        title: "Cloud security essentials",
        kind: "Course",
        value: "92% completion",
        accent: "red",
      },
      { title: "Instructor onboarding", kind: "Program", value: "4 applications", accent: "green" },
    ],
  },
} satisfies Record<
  PortalRole,
  {
    role: string;
    title: string;
    greeting: string;
    subheading: string;
    stats: { label: string; value: string; detail: string; icon: LucideIcon }[];
    focusTitle: string;
    focusName: string;
    focusMeta: string;
    progress: number;
    nextTitle: string;
    nextName: string;
    nextMeta: string;
    roster: { title: string; kind: string; value: string; accent: string }[];
  }
>;
