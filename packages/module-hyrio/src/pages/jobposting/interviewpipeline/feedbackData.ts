import { z } from "zod";

/** Static data and form rules for the interview feedback screen, until the interview APIs are connected. */

export const ratingOptions = [
  { value: "1", label: "1 - Poor" },
  { value: "2", label: "2 - Below average" },
  { value: "3", label: "3 - Average" },
  { value: "4", label: "4 - Good" },
  { value: "5", label: "5 - Excellent" },
];

export const recommendationOptions = [
  { value: "1", label: "Strongly recommend" },
  { value: "2", label: "Recommend" },
  { value: "3", label: "Neutral" },
  { value: "4", label: "Do not recommend" },
];

export const interviewStatusOptions = [
  { value: "In Progress", label: "In Progress" },
  { value: "On Hold", label: "On Hold" },
  { value: "Selected", label: "Selected" },
  { value: "Rejected", label: "Rejected" },
];

export const panelOptions = [
  { value: "1", label: "Meera Iyer" },
  { value: "2", label: "Arjun Patel" },
  { value: "3", label: "Divya Menon" },
];

export interface FeedbackRow {
  panelId: number;
  interviewerName: string;
  roundName: string;
  technicalSkills: string;
  communicationSkills: string;
  problemSolvingSkills: string;
  roleSuitability: string;
  rating: string;
  recommendation: string;
  strengths: string;
  areasOfImprovement: string;
  feedback: string;
  /** yyyy-mm-dd */
  submittedOn: string;
}

export interface RoundRow {
  id: number;
  roundNumber: number;
  roundName: string;
  date: string;
  time: string;
  mode: string;
  venue: string | null;
  meetingLink: string | null;
  status: "In Progress" | "On Hold" | "Selected" | "Rejected";
  panel: string[];
}

export const initialFeedbacks: FeedbackRow[] = [
  { panelId: 1, interviewerName: "Meera Iyer", roundName: "Technical Round 1", technicalSkills: "4", communicationSkills: "4", problemSolvingSkills: "3", roleSuitability: "4", rating: "4", recommendation: "2", strengths: "Strong SQL and clear thinking.", areasOfImprovement: "Needs more exposure to data modelling.", feedback: "Solid fundamentals. Answered most of the analytical questions well and explained trade-offs clearly.", submittedOn: "2026-12-19" },
  { panelId: 2, interviewerName: "Arjun Patel", roundName: "Technical Round 1", technicalSkills: "3", communicationSkills: "4", problemSolvingSkills: "4", roleSuitability: "3", rating: "3", recommendation: "3", strengths: "Good communicator.", areasOfImprovement: "Python depth is limited.", feedback: "Comfortable with reporting tools; coding exercise was only partly completed.", submittedOn: "2026-12-19" },
];

export const initialRounds: RoundRow[] = [
  { id: 1, roundNumber: 1, roundName: "Technical Round 1", date: "2026-12-19", time: "10:00 AM - 11:00 AM", mode: "Online", venue: null, meetingLink: "https://meet.example.com/abc-defg", status: "Selected", panel: ["Meera Iyer", "Arjun Patel"] },
  { id: 2, roundNumber: 2, roundName: "Managerial Round", date: "2026-12-27", time: "03:00 PM - 04:00 PM", mode: "Offline", venue: "Hyderabad office, Room 4B", meetingLink: null, status: "In Progress", panel: ["Divya Menon"] },
];

const picked = (label: string) => z.string().nullable().refine((v) => Boolean(v), `${label}: choose one.`);

export const feedbackSchema = z.object({
  panelId: picked("Interviewer"),
  technicalSkills: picked("Technical skills"),
  communicationSkills: picked("Communication skills"),
  problemSolvingSkills: picked("Problem-solving skills"),
  roleSuitability: picked("Role suitability"),
  rating: picked("Overall rating"),
  recommendation: picked("Recommendation"),
  strengths: z.string().trim().max(500, "Strengths: at most 500 characters."),
  areasOfImprovement: z.string().trim().min(1, "Areas of improvement: enter it.").max(500, "Areas of improvement: at most 500 characters."),
  feedback: z.string().trim().min(1, "Feedback: enter it.").max(2000, "Feedback: at most 2000 characters."),
});
export type FeedbackForm = z.infer<typeof feedbackSchema>;

export const emptyFeedback: FeedbackForm = {
  panelId: null,
  technicalSkills: null,
  communicationSkills: null,
  problemSolvingSkills: null,
  roleSuitability: null,
  rating: null,
  recommendation: null,
  strengths: "",
  areasOfImprovement: "",
  feedback: "",
};

export const overallSchema = z.object({
  interviewStatus: picked("Interview status"),
  remarks: z.string().trim().max(1000, "Remarks: at most 1000 characters."),
});
export type OverallForm = z.infer<typeof overallSchema>;

export const label = (options: { value: string; label: string }[], value: string) => options.find((o) => o.value === value)?.label ?? "—";
