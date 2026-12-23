import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Layers,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { AcademyFooter } from "@/components/cyberbodha/AcademyFooter";
import { AcademyHeader } from "@/components/cyberbodha/AcademyHeader";
import { CourseEnquiryModal } from "@/components/cyberbodha/CourseEnquiryModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  LEARNING_DOMAINS,
  LEARNING_PATH_COURSES,
  getLearningPathCourseById,
} from "@/data/learning-paths";

export const Route = createFileRoute("/paths/$courseId")({
  loader: ({ params }) => {
    const course = getLearningPathCourseById(params.courseId);
    if (!course) {
      throw notFound();
    }
    return { course };
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData
          ? `${loaderData.course.title} | CyberBodha Learning Paths`
          : "Learning Path | CyberBodha",
      },
      {
        name: "description",
        content: loaderData?.course.summary ?? "CyberBodha Learning Path course details.",
      },
    ],
  }),
  component: LearningPathDetailPage,
});

function LearningPathDetailPage() {
  const { course } = Route.useLoaderData();
  const mappedDomains = LEARNING_DOMAINS.filter((d) => course.domainIds.includes(d.id));
  const relatedPaths = LEARNING_PATH_COURSES.filter(
    (other) => other.id !== course.id && other.domainIds.some((d) => course.domainIds.includes(d)),
  ).slice(0, 3);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <AcademyHeader />

      <main className="flex-1">
        <section className="border-b border-border bg-gradient-to-b from-card/70 to-background px-4 py-12 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-5xl space-y-6">
            <Link
              to="/paths"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to All 10 Learning Paths</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="text-xs font-semibold">
                {course.category}
              </Badge>
              <Badge variant="outline" className="text-xs">
                {course.level}
              </Badge>
              <Badge variant="outline" className="gap-1 text-xs">
                <Clock className="h-3 w-3" />
                {course.estimatedHours} Hours Est.
              </Badge>
              <span className="text-xs font-mono text-muted-foreground">{course.id}</span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl text-foreground">
              {course.title}
            </h1>

            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-3xl">
              {course.summary}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <CourseEnquiryModal
                defaultCourseSlug={course.deepCourseSlug ?? course.id}
                sourceContext={`Learning Path Detail: ${course.id}`}
                trigger={
                  <Button size="lg" className="gap-2 text-xs sm:text-sm font-semibold">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Enquire / Enroll in This Path</span>
                  </Button>
                }
              />
              {course.deepCourseSlug ? (
                <Button asChild variant="outline" size="lg" className="gap-2 text-xs sm:text-sm">
                  <Link to="/courses/$slug" params={{ slug: course.deepCourseSlug }}>
                    <span>View Full Module Syllabus</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              ) : null}
            </div>
          </div>
        </section>

        <section className="px-4 py-12 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-5xl grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-8">
              <div className="rounded-2xl border border-border bg-card p-6 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <Terminal className="h-4 w-4 text-primary" />
                  <h2>Format &amp; Practical Lab Scope</h2>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {course.formatScope}
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
                <h2 className="text-base font-bold text-foreground">Key Curriculum Highlights</h2>
                <ul className="space-y-3">
                  {course.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-muted-foreground"
                    >
                      <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <aside className="space-y-6">
              <div className="rounded-2xl border border-border bg-card p-6 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
                  <Award className="h-4 w-4" />
                  <span>Certification Alignment</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {course.certifications.map((cert) => (
                    <Badge key={cert} variant="secondary" className="text-xs">
                      {cert}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-card p-6 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
                  <Layers className="h-4 w-4" />
                  <span>Learning Domains</span>
                </div>
                <div className="space-y-2">
                  {mappedDomains.map((domain) => (
                    <div key={domain.id} className="rounded-lg border border-border/80 p-3">
                      <p className="text-xs font-bold text-foreground">
                        {domain.number} · {domain.title}
                      </p>
                      <p className="mt-1 text-[11px] text-muted-foreground">{domain.tagline}</p>
                    </div>
                  ))}
                </div>
              </div>

              {relatedPaths.length > 0 ? (
                <div className="rounded-2xl border border-border bg-card p-6 space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Related Learning Paths
                  </p>
                  <div className="space-y-2">
                    {relatedPaths.map((rel) => (
                      <Link
                        key={rel.id}
                        to="/paths/$courseId"
                        params={{ courseId: rel.id }}
                        className="block rounded-lg border border-border/70 p-3 text-xs hover:border-primary/50 transition-colors"
                      >
                        <p className="font-semibold text-foreground">{rel.title}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {rel.level} · {rel.estimatedHours}h
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}
            </aside>
          </div>
        </section>
      </main>

      <AcademyFooter />
    </div>
  );
}
