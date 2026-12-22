"use client";

import { motion } from "motion/react";
import { Award, Clock, Flame, TrendingUp } from "lucide-react";
import type { ChecklistTopic, QuizResult } from "@/types";
import { QUIZZES, SUBJECTS, WEEKLY_STUDY_HOURS } from "@/data/mockData";

interface AnalyticsViewProps {
  checklist: ChecklistTopic[];
  results: QuizResult[];
}

export function AnalyticsView({ checklist, results }: AnalyticsViewProps) {
  const totalHours = WEEKLY_STUDY_HOURS.reduce((sum, d) => sum + d.hours, 0).toFixed(1);
  const maxHour = Math.max(...WEEKLY_STUDY_HOURS.map((d) => Math.max(d.hours, d.target)));
  const avgQuizPct = results.length
    ? Math.round((results.reduce((s, r) => s + r.score / r.total, 0) / results.length) * 100)
    : 0;
  const doneTopics = checklist.filter((c) => c.completed).length;

  const stats = [
    { label: "Hours This Week", value: `${totalHours}h`, icon: Clock, color: "text-apple-blue bg-apple-blue/10" },
    { label: "Avg Quiz Accuracy", value: `${avgQuizPct}%`, icon: Award, color: "text-apple-green bg-apple-green/10" },
    { label: "Topics Completed", value: `${doneTopics}/${checklist.length}`, icon: TrendingUp, color: "text-apple-purple bg-apple-purple/10" },
    { label: "Active Streak", value: "9 Days", icon: Flame, color: "text-apple-orange bg-apple-orange/10" },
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
          Weekly focus trends, CIE benchmarks, and recent quiz performance.
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="apple-card p-5">
            <div className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl ${color}`}>
              <Icon className="h-5 w-5" />
            </div>
            <p className="font-display text-2xl font-bold text-neutral-900 dark:text-white">{value}</p>
            <p className="text-xs text-apple-subtle-light dark:text-apple-subtle-dark">{label}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-5 lg:grid-cols-5">
        <div className="apple-card p-5 lg:col-span-3">
          <h3 className="font-display text-lg font-semibold text-neutral-900 dark:text-white">
            Weekly Study Hours
          </h3>
          <p className="text-xs text-apple-subtle-light dark:text-apple-subtle-dark">
            Compared against daily target (dashed line)
          </p>

          <div className="mt-6 flex h-48 items-end justify-between gap-3">
            {WEEKLY_STUDY_HOURS.map((day) => {
              const barPct = Math.round((day.hours / maxHour) * 100);
              const metTarget = day.hours >= day.target;
              return (
                <div key={day.day} className="flex flex-1 flex-col items-center gap-2">
                  <span className="text-[11px] font-medium text-neutral-600 dark:text-neutral-300">
                    {day.hours}h
                  </span>
                  <div className="relative flex h-32 w-full items-end overflow-hidden rounded-xl bg-black/[0.04] dark:bg-white/[0.06]">
                    <div
                      className={`w-full rounded-xl transition-all duration-500 ${
                        metTarget ? "bg-apple-blue" : "bg-apple-blue/45"
                      }`}
                      style={{ height: `${barPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-apple-subtle-light dark:text-apple-subtle-dark">
                    {day.day}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="apple-card p-5 lg:col-span-2">
          <h3 className="font-display text-lg font-semibold text-neutral-900 dark:text-white">
            Recent Quiz History
          </h3>
          <div className="mt-4 space-y-2.5">
            {results.length === 0 ? (
              <p className="text-xs text-apple-subtle-light dark:text-apple-subtle-dark">
                No quizzes completed yet.
              </p>
            ) : (
              results.map((r, idx) => {
                const quiz = QUIZZES.find((q) => q.id === r.quizId);
                const pct = Math.round((r.score / r.total) * 100);
                return (
                  <div
                    key={`${r.quizId}-${idx}`}
                    className="flex items-center justify-between rounded-xl border border-apple-border-light bg-black/[0.015] px-3.5 py-2.5 dark:border-apple-border-dark dark:bg-white/[0.03]"
                  >
                    <div>
                      <p className="text-xs font-semibold text-neutral-900 dark:text-white">
                        {quiz?.title ?? r.quizId}
                      </p>
                      <p className="text-[11px] text-apple-subtle-light dark:text-apple-subtle-dark">
                        {r.completedAt}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        pct >= 75 ? "bg-apple-green/10 text-apple-green" : "bg-apple-orange/10 text-apple-orange"
                      }`}
                    >
                      {r.score}/{r.total} ({pct}%)
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      <section className="apple-card p-5">
        <h3 className="font-display text-lg font-semibold text-neutral-900 dark:text-white">
          CIE Internal Score Comparison
        </h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {SUBJECTS.map((s) => {
            const avg = ((s.cie1 + s.cie2) / 2).toFixed(1);
            return (
              <div
                key={s.id}
                className="rounded-xl border border-apple-border-light bg-black/[0.015] p-3.5 dark:border-apple-border-dark dark:bg-white/[0.03]"
              >
                <p className="text-[11px] font-semibold" style={{ color: s.color }}>
                  {s.code} · {s.shortName}
                </p>
                <p className="mt-1 font-display text-xl font-bold text-neutral-900 dark:text-white">
                  {avg}
                  <span className="text-xs font-normal text-apple-subtle-light dark:text-apple-subtle-dark">/30</span>
                </p>
                <p className="mt-1 text-[11px] text-apple-subtle-light dark:text-apple-subtle-dark">
                  CIE1: {s.cie1} · CIE2: {s.cie2}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </motion.div>
  );
}
