export type TabKey = "overview" | "planner" | "checklist" | "tests" | "analytics" | "campus" | "drone";

export type Priority = "high" | "medium" | "low";

export interface Subject {
  id: string;
  code: string;
  name: string;
  shortName: string;
  credits: number;
  color: string;
  attendance: number;
  cie1: number;
  cie2: number;
  cieMax: number;
  examDate: string;
}

export interface StudyTask {
  id: string;
  title: string;
  subjectCode: string;
  durationMins: number;
  priority: Priority;
  completed: boolean;
  dueLabel: string;
}

export interface ChecklistTopic {
  id: string;
  subjectId: string;
  moduleNumber: number;
  title: string;
  estimatedMins: number;
  completed: boolean;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Quiz {
  id: string;
  subjectCode: string;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  durationMins: number;
  questions: QuizQuestion[];
}

export interface QuizResult {
  quizId: string;
  score: number;
  total: number;
  completedAt: string;
}

export interface CampusBuilding {
  id: string;
  name: string;
  code: string;
  category: "Academic" | "Library" | "Dining" | "Admin" | "Activity";
  x: number;
  y: number;
  description: string;
  hours: string;
  highlights: string[];
}

export interface WeeklyStudyDay {
  day: string;
  hours: number;
  target: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}
