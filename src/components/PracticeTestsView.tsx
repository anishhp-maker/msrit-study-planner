"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Clock, Play, Trophy } from "lucide-react";
import type { Quiz, QuizResult } from "@/types";
import { QUIZZES } from "@/data/mockData";

interface PracticeTestsViewProps {
  results: QuizResult[];
  onLaunchQuiz: (quiz: Quiz) => void;
}

const DIFF_STYLE = {
  Easy: "bg-apple-green/10 text-apple-green",
  Medium: "bg-apple-orange/10 text-apple-orange",
  Hard: "bg-apple-red/10 text-apple-red",
};

export function PracticeTestsView({ results, onLaunchQuiz }: PracticeTestsViewProps) {
  const [filter, setFilter] = useState<"All" | "Easy" | "Medium" | "Hard">("All");

  const filtered = filter === "All" ? QUIZZES : QUIZZES.filter((q) => q.difficulty === filter);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-display-tight text-neutral-900 dark:text-white">
            Practice Tests & Drills
          </h2>
          <p className="text-sm text-apple-subtle-light dark:text-apple-subtle-dark">
            Interactive timed quizzes with instant explanations.
          </p>
        </div>

        <div className="flex gap-1 rounded-xl bg-black/[0.04] p-1 dark:bg-white/[0.06]">
          {(["All", "Easy", "Medium", "Hard"] as const).map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => setFilter(tier)}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                filter === tier
                  ? "bg-white text-neutral-900 shadow-apple-sm dark:bg-apple-card-secondaryDark dark:text-white"
                  : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400"
              }`}
            >
              {tier}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((quiz) => {
          const best = results
            .filter((r) => r.quizId === quiz.id)
            .sort((a, b) => b.score / b.total - a.score / a.total)[0];

          return (
            <div key={quiz.id} className="apple-card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-apple-blue">{quiz.subjectCode}</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${DIFF_STYLE[quiz.difficulty]}`}>
                    {quiz.difficulty}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-lg font-semibold text-neutral-900 dark:text-white">
                  {quiz.title}
                </h3>
                <div className="mt-2 flex items-center gap-4 text-xs text-apple-subtle-light dark:text-apple-subtle-dark">
                  <span>{quiz.questions.length} questions</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {quiz.durationMins} min
                  </span>
                  {best && (
                    <span className="inline-flex items-center gap-1 font-medium text-apple-green">
                      <Trophy className="h-3.5 w-3.5" />
                      Best: {best.score}/{best.total}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onLaunchQuiz(quiz)}
                className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-apple-blue px-4 py-2.5 text-sm font-medium text-white shadow-apple-sm transition hover:bg-apple-blue/90"
              >
                <Play className="h-4 w-4" />
                {best ? "Retake Quiz" : "Start Quiz"}
              </button>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
