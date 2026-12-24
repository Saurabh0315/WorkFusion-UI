import type { ModuleManifest } from "@techraq-platform/platform";
import { Briefcase, CalendarClock, FileText, UserSearch } from "lucide-react";
import { redirect } from "react-router";

/** Hyrio: Hiring (requisitions, candidates, hire) and HRMS (employees, departments). API: /api/hyrio. */
export const hyrioModule: ModuleManifest = {
  id: "hyrio",
  label: "Hyrio",
  basePath: "/hyrio",
  requires: "hyrio.access",
  icon: Briefcase,
  description: "Hiring and HRMS: requisitions, candidates and employees",
  nav: [
    { id: "hyrio-candidates", label: "Candidates", path: "candidates", icon: UserSearch, requires: "hyrio.candidates.read" },
    { id: "hyrio-job-postings", label: "Job postings", path: "job-postings", icon: FileText, requires: "hyrio.jobpostings.read" },
    { id: "hyrio-interviews", label: "Interviews", path: "interviews", icon: CalendarClock, requires: "hyrio.interviews.read" },
  ],
  routes: [
    { index: true, lazy: async () => ({ Component: (await import("./pages/RequisitionsPage")).RequisitionsPage }) },
    { path: "requisitions", lazy: async () => ({ Component: (await import("./pages/RequisitionsPage")).RequisitionsPage }) },
    { path: "requisitions/:id", lazy: async () => ({ Component: (await import("./pages/RequisitionDetailPage")).RequisitionDetailPage }) },
    { path: "candidates", lazy: async () => ({ Component: (await import("./pages/candidate/list/CandidatesPage")).CandidatesPage }) },
    { path: "candidates/new", lazy: async () => ({ Component: (await import("./pages/candidate/add/CandidateAddPage")).CandidateAddPage }) },
    { path: "candidates/:id/edit", lazy: async () => ({ Component: (await import("./pages/candidate/edit/CandidateEditPage")).CandidateEditPage }) },
    { path: "job-postings", lazy: async () => ({ Component: (await import("./pages/jobposting/list/JobPostingsPage")).JobPostingsPage }) },
    { path: "job-postings/new", lazy: async () => ({ Component: (await import("./pages/jobposting/add/JobPostingAddPage")).JobPostingAddPage }) },
    { path: "job-postings/:id/candidates", lazy: async () => ({ Component: (await import("./pages/jobposting/matching/MatchingCandidatesPage")).MatchingCandidatesPage }) },
    { path: "job-postings/:id/interview-pipeline", lazy: async () => ({ Component: (await import("./pages/jobposting/interviewpipeline/InterviewPipelinePage")).InterviewPipelinePage }) },
    { path: "job-postings/:id/interview-pipeline/:candidateId/feedback", lazy: async () => ({ Component: (await import("./pages/jobposting/interviewpipeline/InterviewFeedbackPage")).InterviewFeedbackPage }) },
    { path: "job-postings/:id/edit", lazy: async () => ({ Component: (await import("./pages/jobposting/edit/JobPostingEditPage")).JobPostingEditPage }) },
    { path: "interviews", lazy: async () => ({ Component: (await import("./pages/InterviewsPage")).InterviewsPage }) },
    { path: "employees", loader: ({ request }) => redirect(`/config/settings/users${new URL(request.url).search}`), element: null },
  ],
};




