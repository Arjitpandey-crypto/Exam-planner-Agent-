export type Difficulty = "Easy" | "Medium" | "Hard";

export type TopicStatus = "Not started" | "Weak" | "Okay" | "Strong";

export interface ParsedTopic {
  title: string;
  unit: string;
  difficulty: Difficulty;
}

export interface KeyTerm {
  term: string;
  meaning: string;
}

export interface TopicNotes {
  summary: string;
  keyPoints: string[];
  keyTerms: KeyTerm[];
  examTip: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  concept: string;
}

export interface QuizAttempt {
  questions: QuizQuestion[];
  answers: number[];
  score: number;
  missedConcepts: string[];
  submittedAt: string;
  isRetake: boolean;
}

export interface TopicContent {
  notes: TopicNotes;
  initialQuiz: QuizQuestion[];
}

export interface StudyTopic extends ParsedTopic {
  id: string;
  minutes: number;
  scheduledDate: string; // YYYY-MM-DD local date
  status: TopicStatus;
  content?: TopicContent;
  activeQuiz?: QuizQuestion[];
  activeQuizIsRetake?: boolean;
  lastAttempt?: QuizAttempt;
  missedConcepts: string[];
}

export interface StudyDay {
  date: string; // YYYY-MM-DD local date
  type: "learning" | "revision";
  topicIds: string[];
}

export interface RevisionItem {
  id: string;
  topicId: string;
  topicTitle: string;
  date: string; // YYYY-MM-DD local date
  minutes: number; // Always 30
  status: "waiting" | "done";
  createdAt: string;
  completedAt?: string;
}

export type ActivityOutcome = "kept_on_track" | "accepted" | "declined" | "already_scheduled" | "revision_done";

export interface AgentActivityEntry {
  id: string;
  timestamp: string;
  topicId: string;
  topicTitle: string;
  noticed: string;
  suggestion: string;
  choice: string;
  outcome: ActivityOutcome;
}

export interface PendingSuggestion {
  topicId: string;
  topicTitle: string;
  score: number;
  missedConcepts: string[];
  targetDate: string; // YYYY-MM-DD local date
  noticed: string;
  suggestion: string;
  question: string;
}

export interface StudyPlan {
  subject: string;
  syllabus: string;
  examDate: string; // YYYY-MM-DD local date
  createdDate: string; // YYYY-MM-DD local date
  hoursPerDay: number;
  timeWasTight: boolean;
  days: StudyDay[];
  topics: StudyTopic[];
  revisions: RevisionItem[];
  activity: AgentActivityEntry[];
}

export interface SetupDraft {
  subject: string;
  syllabus: string;
  examDate: string;
  hoursPerDay: number;
}
