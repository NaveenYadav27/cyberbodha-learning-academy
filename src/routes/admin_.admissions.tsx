import { createFileRoute } from "@tanstack/react-router";
import { AdmissionsCrmWorkspace } from "@/components/cyberbodha/AdmissionsCrmWorkspace";

export const Route = createFileRoute("/admin_/admissions")({
  head: () => ({
    meta: [
      { title: "Admissions CRM | CyberBodha" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdmissionsCrmPage,
});

function AdmissionsCrmPage() {
  return <AdmissionsCrmWorkspace />;
}
