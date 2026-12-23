"use client";

import { motion } from "motion/react";
import type { ChecklistTopic, Quiz, StudyTask } from "@/types";
import type { TabKey } from "./Navbar";
import { CIEExamReadinessCard } from "@/components/CIEExamReadinessCard";
import { QuickAcademicHubCard } from "@/components/QuickAcademicHubCard";
import { StudyPlannerCard } from "@/components/StudyPlannerCard";
import { AICompanionCard } from "@/components/AICompanionCard";
import { SmartNotesSummarizerCard } from "@/components/SmartNotesSummarizerCard";
import { SimulationSandboxCard } from "@/components/SimulationSandboxCard";
import { SUBJECTS } from "@/data/mockData";

interface OverviewViewProps {
  tasks: StudyTask[];
  checklist: ChecklistTopic[];
  onAddTask: (task: Omit<StudyTask, "id" | "completed">) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onNavigate: (tab: TabKey) => void;
  onLaunchQuiz: (quiz: Quiz) => void;
  featuredQuiz: Quiz;
}

const BAND_TRANSITION = { duration: 0.28, ease: [0.22, 1, 0.36, 1] as const };

export function OverviewView({
  tasks,
  checklist,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onNavigate,
  onLaunchQuiz,
  featuredQuiz,
}: OverviewViewProps) {
  const completedTopics = checklist.filter((c) => c.completed).length;
  const readinessPct = Math.round((completedTopics / Math.max(1, checklist.length)) * 100);
  const pendingTasks = tasks.filter((t) => !t.completed).slice(0, 4).map((t) => `${t.subjectCode}: ${t.title}`).join("; ");
  const studyContext = `Readiness: ${readinessPct}% (${completedTopics}/${checklist.length} modules). Pending tasks: ${pendingTasks || "None"}.`;

  return (
    <div className="space-y-[18px]">
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={BAND_TRANSITION}
        className="grid gap-[18px] lg:grid-cols-[1.15fr_1fr]"
      >
        <CIEExamReadinessCard
          readinessPct={readinessPct}
          completedTopics={completedTopics}
          totalTopics={checklist.length}
          nextExamLabel={`${SUBJECTS[0].shortName} (${SUBJECTS[0].code}) on ${SUBJECTS[0].examDate}`}
          onOpenSyllabus={() => onNavigate("checklist")}
          onOpenAnalytics={() => onNavigate("analytics")}
          onStartQuiz={() => onLaunchQuiz(featuredQuiz)}
        />
        <QuickAcademicHubCard onNavigate={onNavigate} />
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...BAND_TRANSITION, delay: 0.04 }}
        className="grid items-start gap-[18px] lg:grid-cols-[1.45fr_1fr]"
      >
        <StudyPlannerCard
          tasks={tasks}
          onAddTask={onAddTask}
          onToggleTask={onToggleTask}
          onDeleteTask={onDeleteTask}
          compact
        />
        <SimulationSandboxCard />
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...BAND_TRANSITION, delay: 0.075 }}
        className="apple-card p-[22px]"
      >
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-[15px] font-semibold tracking-subhead-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
            Course Progress
          </h2>
          <span className="text-xs font-medium text-apple-subtle-light dark:text-apple-subtle-dark">
            Upcoming exam dates
          </span>
        </div>
        <div className="divide-y divide-apple-border-light dark:divide-apple-border-dark">
          {SUBJECTS.map((subject) => {
            const items = checklist.filter((c) => c.subjectId === subject.id);
            const done = items.filter((c) => c.completed).length;
            const frac = done / Math.max(1, items.length);
            return (
              <div key={subject.id} className="flex items-center gap-4 py-2.5">
                <div className="flex w-44 shrink-0 items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: subject.color }} />
                  <span className="text-[13.5px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">
                    {subject.shortName}
                  </span>
                  <span className="text-xs text-apple-subtle-light dark:text-apple-subtle-dark">{subject.code}</span>
                </div>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[rgba(118,118,128,0.12)] dark:bg-[rgba(118,118,128,0.24)]">
                  <div
                    className="h-full w-full origin-left rounded-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{ transform: `scaleX(${frac})`, backgroundColor: subject.color }}
                  />
                </div>
                <span className="tabular w-10 text-right text-[12.5px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {Math.round(frac * 100)}%
                </span>
                <span className="tabular w-14 text-right text-xs text-apple-subtle-light dark:text-apple-subtle-dark">
                  {subject.examDate}
                </span>
              </div>
            );
          })}
        </div>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...BAND_TRANSITION, delay: 0.11 }}
        className="grid gap-[18px] lg:grid-cols-2"
      >
        <SmartNotesSummarizerCard />
        <AICompanionCard studyContext={studyContext} />
      </motion.section>
    </div>
  );
}
