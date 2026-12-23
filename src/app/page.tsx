"use client";

import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import type { ChecklistTopic, Quiz, QuizResult, StudyTask, TabKey } from "@/types";
import {
  INITIAL_CHECKLIST,
  INITIAL_QUIZ_RESULTS,
  INITIAL_TASKS,
  QUIZZES,
} from "@/data/mockData";
import { useStorage } from "@/hooks/useStorage";
import { DynamicBackground } from "@/components/DynamicBackground";
import { Navbar } from "@/components/Navbar";
import { OverviewView } from "@/components/OverviewView";
import { StudyPlannerCard } from "@/components/StudyPlannerCard";
import { ChecklistView } from "@/components/ChecklistView";
import { PracticeTestsView } from "@/components/PracticeTestsView";
import { AnalyticsView } from "@/components/AnalyticsView";
import { CampusMapCard } from "@/components/CampusMapCard";
import { QuizPlayerModal } from "@/components/QuizPlayerModal";
import { SmartNotesSummarizerCard } from "@/components/SmartNotesSummarizerCard";
import { AICompanionCard } from "@/components/AICompanionCard";
import { MotionButton } from "@/components/MotionButton";

const PAGE_META: Record<TabKey, { title: string; subtitle: string }> = {
  overview: {
    title: "Overview",
    subtitle: "CIE readiness, today's priorities, and score planning.",
  },
  planner: {
    title: "Planner",
    subtitle: "Organize focus tasks, condense lecture notes, and ask quick questions.",
  },
  checklist: {
    title: "Syllabus",
    subtitle: "Track module completion across Maths, Physics, Soft Skills & C-Programming.",
  },
  tests: {
    title: "Practice Tests",
    subtitle: "Short timed drills with immediate explanations.",
  },
  analytics: {
    title: "Analytics",
    subtitle: "Weekly study consistency, quiz accuracy, and internal scores.",
  },
  campus: {
    title: "Campus Map",
    subtitle: "MSRIT Mathikere buildings, hours, and study spots.",
  },
};

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [isDark, setIsDark] = useStorage<boolean>("msrit-theme-dark", false);
  const [tasks, setTasks] = useStorage<StudyTask[]>("msrit-tasks-v2", INITIAL_TASKS);
  const [checklist, setChecklist] = useStorage<ChecklistTopic[]>("msrit-checklist-v2", INITIAL_CHECKLIST);
  const [results, setResults] = useStorage<QuizResult[]>("msrit-quiz-results-v2", INITIAL_QUIZ_RESULTS);
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  const handleAddTask = (task: Omit<StudyTask, "id" | "completed">) => {
    setTasks((prev) => [{ ...task, id: `t-${Date.now()}`, completed: false }, ...prev]);
  };

  const handleToggleTask = (id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  };

  const handleDeleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleToggleTopic = (id: string) => {
    setChecklist((prev) => prev.map((c) => (c.id === id ? { ...c, completed: !c.completed } : c)));
  };

  const handleQuizComplete = (quizId: string, score: number, total: number) => {
    setResults((prev) => [{ quizId, score, total, completedAt: "Just now" }, ...prev]);
  };

  const meta = PAGE_META[activeTab];

  const completedTopics = checklist.filter((c) => c.completed).length;
  const readinessPct = Math.round((completedTopics / Math.max(1, checklist.length)) * 100);
  const pendingTasks = tasks.filter((t) => !t.completed).slice(0, 4).map((t) => `${t.subjectCode}: ${t.title}`).join("; ");
  const studyContext = `Readiness: ${readinessPct}% (${completedTopics}/${checklist.length} modules). Pending tasks: ${pendingTasks || "None"}.`;

  return (
    <div className="relative min-h-screen">
      <DynamicBackground />
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
      />

      <main className="mx-auto max-w-[1120px] px-6 pb-14 pt-7">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[30px] font-semibold leading-tight tracking-[-0.032em] text-[#1d1d1f] dark:text-[#f5f5f7]">
              {meta.title}
            </h1>
            <p className="mt-1 text-sm text-[#6e6e73] dark:text-[#a1a1a6]">{meta.subtitle}</p>
          </div>
          {activeTab === "overview" && (
            <MotionButton size="sm" onClick={() => setActiveQuiz(QUIZZES[0])}>
              <Play className="h-3.5 w-3.5 fill-current" />
              Quick Quiz
            </MotionButton>
          )}
        </div>

        {activeTab === "overview" && (
          <OverviewView
            tasks={tasks}
            checklist={checklist}
            onAddTask={handleAddTask}
            onToggleTask={handleToggleTask}
            onDeleteTask={handleDeleteTask}
            onNavigate={setActiveTab}
            onLaunchQuiz={setActiveQuiz}
            featuredQuiz={QUIZZES[0]}
          />
        )}

        {activeTab === "planner" && (
          <div className="grid items-start gap-[18px] lg:grid-cols-[1.45fr_1fr]">
            <StudyPlannerCard
              tasks={tasks}
              onAddTask={handleAddTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
            />
            <div className="space-y-[18px]">
              <SmartNotesSummarizerCard />
              <AICompanionCard studyContext={studyContext} />
            </div>
          </div>
        )}

        {activeTab === "checklist" && (
          <ChecklistView checklist={checklist} onToggleTopic={handleToggleTopic} />
        )}

        {activeTab === "tests" && (
          <PracticeTestsView results={results} onLaunchQuiz={setActiveQuiz} />
        )}

        {activeTab === "analytics" && <AnalyticsView checklist={checklist} results={results} />}

        {activeTab === "campus" && <CampusMapCard />}
      </main>

      <footer className="mx-auto flex max-w-[1120px] flex-wrap justify-between gap-2 border-t border-apple-border-light px-6 py-5 text-xs text-apple-subtle-light dark:border-apple-border-dark dark:text-apple-subtle-dark">
        <span>MSRIT Study Planner · Semester I</span>
        <span>Data stored locally in browser</span>
      </footer>

      <QuizPlayerModal
        quiz={activeQuiz}
        onClose={() => setActiveQuiz(null)}
        onComplete={handleQuizComplete}
      />
    </div>
  );
}
