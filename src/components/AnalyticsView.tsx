"use client";

import { motion } from "motion/react";
import { Award, CheckCircle2, ClipboardList, BookOpen } from "lucide-react";
import type { ChecklistTopic, QuizResult, StudyTask } from "@/types";
import type { ReadinessSummary } from "@/lib/readiness";
import { QUIZZES, SUBJECTS } from "@/data/mockData";

interface AnalyticsViewProps {
  checklist: ChecklistTopic[];
  tasks: StudyTask[];
  results: QuizResult[];
  readiness: ReadinessSummary;
}

export function AnalyticsView({ checklist, tasks, results, readiness }: AnalyticsViewProps) {
  const validResults = results.filter((result) => result.total > 0);
  const avgQuizPct = validResults.length
    ? Math.round(
        (validResults.reduce((sum, result) => sum + result.score / result.total, 0) /
          validResults.length) *
          100,
      )
    : 0;
  const doneTopics = checklist.filter((topic) => topic.completed).length;
  const doneTasks = tasks.filter((task) => task.completed).length;

  const stats = [
    {
      label: "CIE Readiness",
      value: `${readiness.overall}%`,
      detail: "Evidence-based estimate",
      icon: Award,
      color: "text-apple-blue bg-apple-blue/10",
    },
    {
      label: "Test Accuracy",
      value: `${avgQuizPct}%`,
      detail: `${validResults.length} completed test(s)`,
      icon: CheckCircle2,
      color: "text-apple-green bg-apple-green/10",
    },
    {
      label: "Syllabus Topics",
      value: `${doneTopics}/${checklist.length}`,
      detail: "Marked complete",
      icon: BookOpen,
      color: "text-apple-purple bg-apple-purple/10",
    },
    {
      label: "Planner Tasks",
      value: `${doneTasks}/${tasks.length}`,
      detail: "Marked complete",
      icon: ClipboardList,
      color: "text-apple-orange bg-apple-orange/10",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <div>
        <h2 className="font-display text-2xl font-bold tracking-display-tight text-neutral-900 dark:text-white">
          Performance Analytics
        </h2>
        <p className="text-sm text-apple-subtle-light dark:text-apple-subtle-dark">
          Every metric below is calculated from your saved activity in this browser. No demo hours, streaks, or CIE marks.
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, detail, icon: Icon, color }) => (
          <div key={label} className="apple-card p-5">
            <div className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl ${color}`}>
              <Icon className="h-5 w-5" />
            </div>
            <p className="font-display text-2xl font-bold text-neutral-900 dark:text-white">{value}</p>
            <p className="text-xs text-apple-subtle-light dark:text-apple-subtle-dark">{label}</p>
            <p className="mt-1 text-[11px] text-apple-subtle-light dark:text-apple-subtle-dark">{detail}</p>
          </div>
        ))}
      </section>

      <section className="apple-card p-5">
        <h3 className="font-display text-lg font-semibold text-neutral-900 dark:text-white">
          Subject-wise CIE Readiness
        </h3>
        <p className="text-xs text-apple-subtle-light dark:text-apple-subtle-dark">
          Credit-weighted overall score; each subject uses its own tests, syllabus topics, and planner tasks.
        </p>
        <div className="mt-4 space-y-4">
          {SUBJECTS.map((subject) => {
            const item = readiness.subjects.find((entry) => entry.subjectId === subject.id);
            const value = item?.readiness ?? 0;
            return (
              <div key={subject.id}>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-neutral-900 dark:text-white">
                    {subject.code} · {subject.shortName}
                  </span>
                  <span className="tabular text-xs font-semibold text-neutral-900 dark:text-white">
                    {value}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.08]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${value}%`, backgroundColor: subject.color }}
                  />
                </div>
                <div className="mt-1 flex flex-wrap gap-x-3 text-[10px] text-apple-subtle-light dark:text-apple-subtle-dark">
                  <span>Test accuracy: {Math.round((item?.quizAccuracy ?? 0) * 100)}%</span>
                  <span>Syllabus: {Math.round((item?.syllabusCompletion ?? 0) * 100)}%</span>
                  <span>Tasks: {Math.round((item?.taskCompletion ?? 0) * 100)}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="apple-card p-5">
        <h3 className="font-display text-lg font-semibold text-neutral-900 dark:text-white">
          Recent Quiz History
        </h3>
        <div className="mt-4 space-y-2.5">
          {validResults.length === 0 ? (
            <div className="rounded-xl border border-dashed border-apple-border-light px-4 py-8 text-center dark:border-apple-border-dark">
              <p className="text-sm font-medium text-neutral-800 dark:text-neutral-200">No completed tests yet</p>
              <p className="mt-1 text-xs text-apple-subtle-light dark:text-apple-subtle-dark">
                Finish a practice test to see your score and subject accuracy here.
              </p>
            </div>
          ) : (
            validResults.map((result, index) => {
              const quiz = QUIZZES.find((entry) => entry.id === result.quizId);
              const pct = Math.round((result.score / result.total) * 100);
              return (
                <div
                  key={`${result.quizId}-${index}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-apple-border-light bg-black/[0.015] px-3.5 py-2.5 dark:border-apple-border-dark dark:bg-white/[0.03]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-neutral-900 dark:text-white">
                      {quiz?.title ?? result.quizId}
                    </p>
                    <p className="text-[11px] text-apple-subtle-light dark:text-apple-subtle-dark">
                      {result.completedAt}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      pct >= 75
                        ? "bg-apple-green/10 text-apple-green"
                        : "bg-apple-orange/10 text-apple-orange"
                    }`}
                  >
                    {result.score}/{result.total} ({pct}%)
                  </span>
                </div>
              );
            })
          )}
        </div>
      </section>
    </motion.div>
  );
}
