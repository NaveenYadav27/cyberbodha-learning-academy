import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Calendar, CheckCircle2, Clock, ShieldCheck, Users } from "lucide-react";
import { AcademyFooter } from "@/components/cyberbodha/AcademyFooter";
import { AcademyHeader } from "@/components/cyberbodha/AcademyHeader";
import { CourseEnquiryModal } from "@/components/cyberbodha/CourseEnquiryModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { COHORT_16_WEEK_PLAN, getCohortById } from "@/data/cohorts";

export const Route = createFileRoute("/cohorts/$cohortId")({
  loader: ({ params }) => {
    const cohort = getCohortById(params.cohortId);
    if (!cohort) {
      throw notFound();
    }
    return { cohort };
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData
          ? `${loaderData.cohort.name} | CyberBodha Cohorts`
          : "Cohort Plan | CyberBodha",
      },
    ],
  }),
  component: CohortDetailPage,
});

function CohortDetailPage() {
  const { cohort } = Route.useLoaderData();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <AcademyHeader />

      <main className="flex-1">
        <section className="border-b border-border bg-gradient-to-b from-card/70 to-background px-4 py-12 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl space-y-5">
            <Link
              to="/cohorts"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to All Cohorts</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              <Badge>{cohort.status}</Badge>
              <Badge variant="outline">{cohort.duration}</Badge>
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <Users className="h-3.5 w-3.5" />
                {cohort.seatsRemaining} seats remaining
              </span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl text-foreground">
              {cohort.name}
            </h1>

            <div className="flex flex-wrap gap-6 text-xs sm:text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-primary" />
                Starts {cohort.startDate}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-primary" />
                {cohort.schedule}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <CourseEnquiryModal
                defaultCourseSlug={cohort.id}
                sourceContext={`Cohort Detail Apply: ${cohort.name}`}
                trigger={
                  <Button size="lg" className="gap-2 text-xs sm:text-sm font-semibold">
                    <ShieldCheck className="h-4 w-4" />
                    <span>
                      Apply Now (₹{cohort.coreWithSpecialisationFeeInr.toLocaleString("en-IN")} Core
                      / ₹{cohort.fundamentalsFeeInr.toLocaleString("en-IN")} Fundamentals)
                    </span>
                  </Button>
                }
              />
            </div>
          </div>
        </section>

        <section className="px-4 py-12 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl space-y-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-primary">
                WEEK-BY-WEEK ROADMAP
              </p>
              <h2 className="text-2xl font-bold text-foreground">16-Week Cohort Plan</h2>
              <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
                120 instructor-led hours + ~200 lab hours across 4 months.
              </p>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-border bg-card">
              <table className="w-full min-w-[720px] text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
                    <th className="p-3.5 font-semibold">Week</th>
                    <th className="p-3.5 font-semibold">Month</th>
                    <th className="p-3.5 font-semibold">Fundamental / Track</th>
                    <th className="p-3.5 font-semibold">Security Theme</th>
                    <th className="p-3.5 font-semibold">Lab / Project Deliverable</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {COHORT_16_WEEK_PLAN.map((row) => (
                    <tr key={row.week} className="hover:bg-muted/20">
                      <td className="p-3.5 font-bold text-primary">
                        W{String(row.week).padStart(2, "0")}
                      </td>
                      <td className="p-3.5 text-muted-foreground">Month {row.month}</td>
                      <td className="p-3.5 font-semibold text-foreground">
                        {row.fundamentalTopic}
                      </td>
                      <td className="p-3.5 text-muted-foreground">{row.securityThemeTopic}</td>
                      <td className="p-3.5 text-muted-foreground">
                        <span className="inline-flex items-start gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                          <span>{row.labDeliverable}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      <AcademyFooter />
    </div>
  );
}
