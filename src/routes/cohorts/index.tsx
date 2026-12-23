import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Layers,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { AcademyFooter } from "@/components/cyberbodha/AcademyFooter";
import { AcademyHeader } from "@/components/cyberbodha/AcademyHeader";
import { CourseEnquiryModal } from "@/components/cyberbodha/CourseEnquiryModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  MANDATORY_FUNDAMENTALS,
  OPTIONAL_COURSES,
  SECURITY_THEMES,
  SPECIALISATIONS,
  UPCOMING_COHORTS,
  type CohortCourseItem,
} from "@/data/cohorts";

export const Route = createFileRoute("/cohorts/")({
  head: () => ({
    meta: [
      { title: "16-Week Cohorts & Schedule | CyberBodha" },
      {
        name: "description",
        content:
          "Join a 16-week CyberBodha cohort: 3 mandatory fundamentals (Linux, Networking, Windows Server), 3 security themes, and 1 specialisation (CSA, CEH v13 AI, or eJPT).",
      },
    ],
  }),
  component: CohortsPage,
});

interface DemandEntry {
  query: string;
  count: number;
}

function CohortCourseCard({
  item,
  demand,
  maxDemand,
}: {
  item: CohortCourseItem;
  demand?: DemandEntry | undefined;
  maxDemand: number;
}) {
  return (
    <article
      className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-sm"
      style={{ borderTopWidth: "4px", borderTopColor: item.accentColor }}
    >
      <div className="space-y-3">
        <p className="text-[11px] font-semibold text-muted-foreground">{item.monthLabel}</p>
        <h3 className="text-base font-bold text-foreground leading-snug">{item.title}</h3>
        <p className="text-xs text-muted-foreground leading-relaxed">{item.summary}</p>

        {demand ? (
          <div className="rounded-lg border border-border/70 bg-muted/20 p-2.5 space-y-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-base font-extrabold text-foreground">
                {demand.count.toLocaleString("en-IN")}
              </span>
              <span className="text-[10px] text-muted-foreground">
                “{demand.query}” jobs in India (30d)
              </span>
            </div>
            <progress
              max={Math.max(1, maxDemand)}
              value={demand.count}
              aria-label={`Job demand for ${item.title}`}
              className="w-full h-1.5 accent-primary"
            />
          </div>
        ) : null}

        <details className="border-t border-border/70 pt-3 text-xs">
          <summary className="cursor-pointer font-semibold text-primary">Open skill tree</summary>
          <ul className="mt-2 list-disc pl-4 space-y-1 text-muted-foreground">
            {item.skills.map((skill) => (
              <li key={skill}>{skill}</li>
            ))}
          </ul>
          <p className="mt-2 text-[11px] text-muted-foreground">
            <strong className="text-foreground">Project:</strong> {item.project}
          </p>
        </details>
      </div>

      {item.deepLinkPathId ? (
        <div className="mt-4 pt-3 border-t border-border/60">
          <Link
            to="/paths/$courseId"
            params={{ courseId: item.deepLinkPathId }}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
          >
            <span>View curriculum &amp; lab scope</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      ) : null}
    </article>
  );
}

function CohortsPage() {
  const [demandMap, setDemandMap] = useState<Record<string, DemandEntry>>({});
  const [demandUpdated, setDemandUpdated] = useState<string | null>(null);

  useEffect(() => {
    const endpoint = (import.meta.env["VITE_DEMAND_API_URL"] as string | undefined)?.trim();
    if (!endpoint) return;
    let active = true;
    fetch(endpoint)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { updated?: string; courses?: Record<string, DemandEntry> } | null) => {
        if (!active || !data?.courses) return;
        setDemandMap(data.courses);
        if (data.updated) setDemandUpdated(data.updated);
      })
      .catch(() => {
        // Optional job demand feed unavailable; fail silently
      });
    return () => {
      active = false;
    };
  }, []);

  const maxDemand = Math.max(1, ...Object.values(demandMap).map((d) => d.count));

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <AcademyHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-border bg-gradient-to-b from-card/70 to-background px-4 py-12 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-3xl space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-semibold text-primary">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>16-WEEK INSTRUCTOR-LED COHORTS · 4-MONTH PATHWAY</span>
                </div>
                <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl text-foreground">
                  Pick a Cohort. Follow Every Month.
                </h1>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                  16 weeks, 5 days a week: 120 instructor-led hours and ~200 hours of labs and
                  practice. Every student completes Linux, Networking, and Windows Server with three
                  security themes, then chooses{" "}
                  <strong className="text-foreground">one specialisation</strong>: CSA, CEH v13 AI,
                  or eJPT.
                </p>
              </div>
              <CourseEnquiryModal
                sourceContext="Cohorts Page Apply CTA"
                trigger={
                  <Button size="lg" className="gap-2 text-xs sm:text-sm font-semibold shrink-0">
                    <Sparkles className="h-4 w-4" />
                    <span>Apply for Next Cohort</span>
                  </Button>
                }
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 pt-2">
              <div className="rounded-xl border border-border bg-card p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Fundamentals Alone (Months 1–3)
                </p>
                <p className="mt-1 text-2xl font-extrabold text-foreground">₹15,000</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Linux, Networking, Windows Server + 3 security themes
                </p>
              </div>
              <div className="rounded-xl border border-primary/40 bg-primary/5 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  Core + One Specialisation (Months 1–4)
                </p>
                <p className="mt-1 text-2xl font-extrabold text-foreground">₹30,000</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Full 16-week cohort including CSA, CEH v13 AI, or eJPT
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Optional Add-On Courses
                </p>
                <p className="mt-1 text-2xl font-extrabold text-foreground">₹5,000 each</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Separate schedule · Databases, Apps, Scripting, Cloud, DevOps, AI
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Upcoming Cohort Batches */}
        <section className="border-b border-border bg-card/30 px-4 py-12 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl space-y-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-primary">
                UPCOMING COHORT SCHEDULE
              </p>
              <h2 className="text-2xl font-bold text-foreground">Available Cohort Batches</h2>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {UPCOMING_COHORTS.map((cohort) => (
                <div
                  key={cohort.id}
                  className="rounded-2xl border border-border bg-card p-6 shadow-sm flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge
                        variant={
                          cohort.status === "Open for Applications" ? "default" : "secondary"
                        }
                        className="text-xs"
                      >
                        {cohort.status}
                      </Badge>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                        <Users className="h-3.5 w-3.5" />
                        {cohort.seatsRemaining} / {cohort.seatsTotal} seats available
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-foreground">{cohort.name}</h3>

                    <div className="space-y-1.5 text-xs text-muted-foreground">
                      <p className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 text-primary" />
                        <span>
                          <strong className="text-foreground">Start Date:</strong>{" "}
                          {cohort.startDate} ({cohort.duration})
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5 text-primary" />
                        <span>{cohort.schedule}</span>
                      </p>
                    </div>

                    <div className="pt-2">
                      <p className="text-[11px] font-semibold text-foreground mb-1.5">
                        Month 4 Specialisation Batches:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {cohort.specialisations.map((spec) => (
                          <Badge key={spec} variant="outline" className="text-[11px]">
                            {spec}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-border/80 flex flex-wrap items-center justify-between gap-3">
                    <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs">
                      <Link to="/cohorts/$cohortId" params={{ cohortId: cohort.id }}>
                        <span>View 16-Week Plan</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                    <CourseEnquiryModal
                      defaultCourseSlug={cohort.id}
                      sourceContext={`Cohort Batch: ${cohort.name}`}
                      trigger={
                        <Button size="sm" className="gap-1.5 text-xs">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>Apply for Cohort</span>
                        </Button>
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Curriculum Breakdown */}
        <section className="px-4 py-12 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl space-y-12">
            {demandUpdated ? (
              <p className="text-xs text-muted-foreground">
                Live India job demand updated {new Date(demandUpdated).toLocaleString("en-IN")}{" "}
                (Adzuna).
              </p>
            ) : null}

            {/* Mandatory Fundamentals */}
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-foreground">
                  Mandatory Fundamentals (Months 1–3)
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Every student takes all three core infrastructure pillars.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {MANDATORY_FUNDAMENTALS.map((item) => (
                  <CohortCourseCard
                    key={item.id}
                    item={item}
                    demand={demandMap[item.title]}
                    maxDemand={maxDemand}
                  />
                ))}
              </div>
            </div>

            {/* Security Themes */}
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-foreground">
                  Security Themes (Included Months 1–3)
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Taught alongside the fundamentals for every cohort student.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {SECURITY_THEMES.map((item) => (
                  <CohortCourseCard key={item.id} item={item} maxDemand={maxDemand} />
                ))}
              </div>
            </div>

            {/* Specialisations */}
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-foreground">
                  Choose One Specialisation (Month 4 · ₹15,000)
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Each specialisation runs its own dedicated batch, range labs, and capstone
                  assessment.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {SPECIALISATIONS.map((item) => (
                  <CohortCourseCard
                    key={item.id}
                    item={item}
                    demand={demandMap[item.title]}
                    maxDemand={maxDemand}
                  />
                ))}
              </div>
            </div>

            {/* Optional Add-on Courses */}
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-foreground">
                  Optional Add-On Courses (₹5,000 each)
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Separate schedule, not part of the core 16-week package.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {OPTIONAL_COURSES.map((item) => (
                  <CohortCourseCard
                    key={item.id}
                    item={item}
                    demand={demandMap[item.title]}
                    maxDemand={maxDemand}
                  />
                ))}
              </div>
            </div>

            {/* Practice Library & Compliance Disclaimer */}
            <div className="rounded-2xl border border-border bg-card p-6 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                <Layers className="h-4 w-4 text-primary" />
                <span>Self-Paced Catalogue &amp; Practice Library (293h)</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Additional specialised modules—including CyberArk PAM &amp; Secrets Security AI and
                extended GRC Mastery simulators—remain available in the{" "}
                <Link to="/paths" className="font-semibold text-primary underline">
                  Learning Paths &amp; Practice Library (/paths)
                </Link>
                .
              </p>
              <p className="text-[11px] text-muted-foreground border-t border-border/70 pt-3">
                <CheckCircle2 className="inline h-3.5 w-3.5 mr-1 text-primary" />
                Certifications change, so confirm with the vendor. Completing a course does not
                automatically award an external certification or guarantee a job. Exam vouchers are
                not included unless stated.
              </p>
            </div>
          </div>
        </section>
      </main>

      <AcademyFooter />
    </div>
  );
}
