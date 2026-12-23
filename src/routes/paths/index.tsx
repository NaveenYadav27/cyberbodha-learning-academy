import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Award,
  Clock,
  Compass,
  Layers,
  Search,
  ShieldCheck,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";
import { AcademyFooter } from "@/components/cyberbodha/AcademyFooter";
import { AcademyHeader } from "@/components/cyberbodha/AcademyHeader";
import { CourseEnquiryModal } from "@/components/cyberbodha/CourseEnquiryModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  LEARNING_DOMAINS,
  LEARNING_PATH_CATEGORIES,
  LEARNING_PATH_COURSES,
  getTotalLearningHours,
  type LearningDomainId,
  type LearningPathLevel,
} from "@/data/learning-paths";

export const Route = createFileRoute("/paths/")({
  head: () => ({
    meta: [
      { title: "Learning Paths & Skill Discovery | CyberBodha" },
      {
        name: "description",
        content:
          "Explore 10 structured CyberBodha courses across 8 learning domains: Linux, Networking, Active Directory, SOC, SIEM, Ethical Hacking, CEH v13 AI, GRC, and CyberArk PAM.",
      },
      { property: "og:title", content: "Learning Paths & Skill Discovery | CyberBodha" },
      {
        property: "og:description",
        content:
          "10 structured academy courses across 8 cybersecurity, networking, GRC, and AI governance domains.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LearningPathsPage,
});

const LEVELS: LearningPathLevel[] = ["Beginner", "Intermediate", "Advanced"];

const LEVEL_BADGE_CLASS: Record<LearningPathLevel, string> = {
  Beginner: "bg-emerald-500/10 text-emerald-700 border-emerald-500/30",
  Intermediate: "bg-sky-500/10 text-sky-700 border-sky-500/30",
  Advanced: "bg-amber-500/10 text-amber-700 border-amber-500/30",
};

function LearningPathsPage() {
  const [selectedDomain, setSelectedDomain] = useState<"all" | LearningDomainId>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedLevel, setSelectedLevel] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const totalHours = getTotalLearningHours();

  const activeDomainObj = useMemo(
    () => LEARNING_DOMAINS.find((d) => d.id === selectedDomain) ?? null,
    [selectedDomain],
  );

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return LEARNING_PATH_COURSES.filter((course) => {
      const matchesDomain = selectedDomain === "all" || course.domainIds.includes(selectedDomain);
      const matchesCategory = selectedCategory === "all" || course.category === selectedCategory;
      const matchesLevel = selectedLevel === "all" || course.level === selectedLevel;
      const matchesSearch =
        q === "" ||
        course.title.toLowerCase().includes(q) ||
        course.id.toLowerCase().includes(q) ||
        course.formatScope.toLowerCase().includes(q) ||
        course.category.toLowerCase().includes(q) ||
        course.certifications.some((c) => c.toLowerCase().includes(q));
      return matchesDomain && matchesCategory && matchesLevel && matchesSearch;
    });
  }, [selectedDomain, selectedCategory, selectedLevel, searchQuery]);

  const hasFilters =
    selectedDomain !== "all" ||
    selectedCategory !== "all" ||
    selectedLevel !== "all" ||
    searchQuery.trim() !== "";

  const clearFilters = () => {
    setSelectedDomain("all");
    setSelectedCategory("all");
    setSelectedLevel("all");
    setSearchQuery("");
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <AcademyHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-border bg-gradient-to-b from-card/70 via-background to-background px-4 py-12 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="max-w-3xl space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-semibold text-primary">
                  <Compass className="h-3.5 w-3.5" />
                  <span>CYBERBODHA LEARNING PATHS &amp; SKILL DISCOVERY</span>
                </div>
                <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl text-foreground">
                  10 Structured Courses Across{" "}
                  <span className="text-primary">8 Learning Domains</span>
                </h1>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                  Progress from Linux &amp; Networking foundations through SOC Triad Labs, SIEM Log
                  Analysis, CEH v13 AI Kali Range, GRC Mastery, and CyberArk PAM Simulators.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <CourseEnquiryModal
                  sourceContext="Learning Paths Page"
                  trigger={
                    <Button size="lg" className="gap-2 text-xs sm:text-sm font-semibold">
                      <Sparkles className="h-4 w-4" />
                      <span>Talk to Admissions</span>
                    </Button>
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 pt-2">
              <div className="rounded-xl border border-border bg-card p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Academy Courses
                </p>
                <p className="mt-1 text-2xl font-extrabold text-foreground">
                  {LEARNING_PATH_COURSES.length}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Learning Domains
                </p>
                <p className="mt-1 text-2xl font-extrabold text-foreground">
                  {LEARNING_DOMAINS.length}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Estimated Hours
                </p>
                <p className="mt-1 text-2xl font-extrabold text-foreground">{totalHours}h</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Lab &amp; Simulator Scope
                </p>
                <p className="mt-1 text-sm font-bold text-primary">
                  VM Labs · Kali · Triad · Console
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 8 Learning Domains Selector */}
        <section className="border-b border-border bg-card/30 px-4 py-10 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-primary">
                  SKILL DISCOVERY DOMAINS
                </p>
                <h2 className="text-xl sm:text-2xl font-bold text-foreground">
                  Filter by Learning Domain
                </h2>
              </div>
              <Button
                variant={selectedDomain === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedDomain("all")}
                className="text-xs"
              >
                All 8 Domains ({LEARNING_PATH_COURSES.length} Courses)
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {LEARNING_DOMAINS.map((domain) => {
                const isSelected = selectedDomain === domain.id;
                const count = LEARNING_PATH_COURSES.filter((c) =>
                  c.domainIds.includes(domain.id),
                ).length;
                return (
                  <button
                    key={domain.id}
                    type="button"
                    onClick={() => setSelectedDomain(isSelected ? "all" : domain.id)}
                    className={`text-left rounded-xl border p-4 transition-all cursor-pointer ${
                      isSelected
                        ? "border-primary bg-primary/5 shadow-sm ring-1 ring-primary/30"
                        : "border-border bg-card hover:border-primary/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-primary">{domain.number}</span>
                      <Badge variant="secondary" className="text-[10px]">
                        {count} {count === 1 ? "course" : "courses"}
                      </Badge>
                    </div>
                    <h3 className="mt-2 text-sm font-bold text-foreground leading-snug">
                      {domain.title}
                    </h3>
                    <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
                      {domain.tagline}
                    </p>
                  </button>
                );
              })}
            </div>

            {activeDomainObj ? (
              <div className="rounded-xl border border-primary/25 bg-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5 max-w-3xl">
                  <div className="flex items-center gap-2 text-xs font-bold text-primary">
                    <Layers className="h-4 w-4" />
                    <span>
                      Domain {activeDomainObj.number}: {activeDomainObj.title}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {activeDomainObj.description}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {activeDomainObj.targetRoles.map((role) => (
                      <span
                        key={role}
                        className="rounded-md bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground"
                      >
                        {role}
                      </span>
                    ))}
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setSelectedDomain("all")}>
                  Show All Domains
                </Button>
              </div>
            ) : null}
          </div>
        </section>

        {/* Course Filters & 10-Course Grid */}
        <section className="px-4 py-12 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl space-y-8">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  aria-label="Search learning paths"
                  placeholder="Search courses, labs, certifications (e.g. CEH, CyberArk, CCNA)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter by category"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="h-9 rounded-md border border-input bg-card px-3 text-xs font-medium text-foreground"
                >
                  <option value="all">All Categories</option>
                  {LEARNING_PATH_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by level"
                  value={selectedLevel}
                  onChange={(e) => setSelectedLevel(e.target.value)}
                  className="h-9 rounded-md border border-input bg-card px-3 text-xs font-medium text-foreground"
                >
                  <option value="all">All Levels</option>
                  {LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>

                {hasFilters ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearFilters}
                    className="gap-1 text-xs"
                  >
                    <X className="h-3.5 w-3.5" />
                    Reset
                  </Button>
                ) : null}
              </div>
            </div>

            {filteredCourses.length === 0 ? (
              <div className="rounded-2xl border border-border bg-card p-12 text-center space-y-3">
                <p className="text-sm font-semibold text-foreground">
                  No learning paths match the current filters.
                </p>
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  Clear Filters
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {filteredCourses.map((course) => (
                  <article
                    key={course.id}
                    className="flex flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-sm transition-all hover:border-primary/50 hover:shadow-md"
                  >
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary">
                            #{String(course.order).padStart(2, "0")}
                          </span>
                          <span className="text-[11px] font-mono text-muted-foreground">
                            {course.id}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className={LEVEL_BADGE_CLASS[course.level]}>
                            {course.level}
                          </Badge>
                          <Badge variant="secondary" className="gap-1 text-[11px]">
                            <Clock className="h-3 w-3" />
                            {course.estimatedHours}h
                          </Badge>
                        </div>
                      </div>

                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                          {course.category}
                        </p>
                        <h3 className="mt-1 text-lg font-bold text-foreground leading-snug">
                          {course.title}
                        </h3>
                        <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                          {course.summary}
                        </p>
                      </div>

                      <div className="rounded-lg border border-border/80 bg-muted/30 p-3 text-xs">
                        <div className="flex items-center gap-1.5 font-semibold text-foreground">
                          <Terminal className="h-3.5 w-3.5 text-primary" />
                          <span>Format &amp; Lab Scope</span>
                        </div>
                        <p className="mt-1 text-muted-foreground">{course.formatScope}</p>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {course.certifications.map((cert) => (
                          <span
                            key={cert}
                            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-0.5 text-[10px] font-medium text-foreground"
                          >
                            <Award className="h-3 w-3 text-primary" />
                            {cert}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-border/80 flex flex-wrap items-center justify-between gap-3">
                      <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs">
                        <Link to="/paths/$courseId" params={{ courseId: course.id }}>
                          <span>View Path Details</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>

                      <CourseEnquiryModal
                        defaultCourseSlug={course.deepCourseSlug ?? course.id}
                        sourceContext={`Learning Path: ${course.id}`}
                        trigger={
                          <Button size="sm" className="gap-1.5 text-xs">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>Enquire / Enroll</span>
                          </Button>
                        }
                      />
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      <AcademyFooter />
    </div>
  );
}
