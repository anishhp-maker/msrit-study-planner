"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Clock, Trophy, X, XCircle } from "lucide-react";
import type { Quiz } from "@/types";
import { cn } from "@/lib/utils";

interface QuizPlayerModalProps {
  quiz: Quiz | null;
  onClose: () => void;
  onComplete: (quizId: string, score: number, total: number) => void;
}

export function QuizPlayerModal({ quiz, onClose, onComplete }: QuizPlayerModalProps) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    setIndex(0);
    setSelected(null);
    setScore(0);
    setFinished(false);
  }, [quiz?.id]);

  if (!quiz) return null;

  const question = quiz.questions[index];
  const progress = ((index + (finished ? 1 : 0)) / quiz.questions.length) * 100;

  const handleSelect = (optIdx: number) => {
    if (selected !== null) return;
    setSelected(optIdx);
    if (optIdx === question.correctIndex) {
      setScore((s) => s + 1);
    }
  };

  const handleNext = () => {
    if (index + 1 < quiz.questions.length) {
      setIndex((i) => i + 1);
      setSelected(null);
    } else {
      setFinished(true);
      onComplete(quiz.id, score, quiz.questions.length);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ type: "spring", stiffness: 420, damping: 32 }}
          className="w-full max-w-xl overflow-hidden rounded-3xl border border-apple-border-light bg-white shadow-apple-modal dark:border-apple-border-dark dark:bg-apple-card-dark"
        >
          <div className="flex items-center justify-between border-b border-apple-border-light px-6 py-4 dark:border-apple-border-dark">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-apple-blue">
                {quiz.subjectCode} · {quiz.difficulty}
              </p>
              <h2 className="font-display text-lg font-semibold text-neutral-900 dark:text-white">{quiz.title}</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close quiz"
              className="rounded-xl p-2 text-neutral-400 transition hover:bg-black/5 hover:text-neutral-800 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="h-1.5 w-full bg-black/[0.05] dark:bg-white/10">
            <div
              className="h-full bg-apple-blue transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="p-6">
            {finished ? (
              <div className="py-4 text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-apple-green/15 text-apple-green">
                  <Trophy className="h-8 w-8" />
                </div>
                <h3 className="font-display text-2xl font-bold text-neutral-900 dark:text-white">
                  {score} / {quiz.questions.length} Correct
                </h3>
                <p className="mt-1 text-sm text-apple-subtle-light dark:text-apple-subtle-dark">
                  {Math.round((score / quiz.questions.length) * 100)}% accuracy — saved to your Analytics history.
                </p>
                <div className="mt-6 flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-xl bg-apple-blue px-5 py-2.5 text-sm font-medium text-white shadow-apple-sm transition hover:bg-apple-blue/90"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="mb-4 flex items-center justify-between text-xs text-apple-subtle-light dark:text-apple-subtle-dark">
                  <span>
                    Question {index + 1} of {quiz.questions.length}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {quiz.durationMins} min
                  </span>
                </div>

                <h3 className="text-base font-semibold leading-snug text-neutral-900 dark:text-white">
                  {question.question}
                </h3>

                <div className="mt-4 space-y-2.5">
                  {question.options.map((opt, optIdx) => {
                    const isCorrect = optIdx === question.correctIndex;
                    const isPicked = optIdx === selected;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => handleSelect(optIdx)}
                        className={cn(
                          "flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition",
                          selected === null &&
                            "border-apple-border-light hover:border-apple-blue/50 hover:bg-apple-blue/[0.03] dark:border-apple-border-dark dark:hover:bg-white/[0.04]",
                          selected !== null &&
                            isCorrect &&
                            "border-apple-green bg-apple-green/10 text-apple-green font-medium",
                          selected !== null &&
                            isPicked &&
                            !isCorrect &&
                            "border-apple-red bg-apple-red/10 text-apple-red font-medium",
                          selected !== null &&
                            !isPicked &&
                            !isCorrect &&
                            "border-apple-border-light opacity-55 dark:border-apple-border-dark"
                        )}
                      >
                        <span>{opt}</span>
                        {selected !== null && isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                        {selected !== null && isPicked && !isCorrect && <XCircle className="h-4 w-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {selected !== null && (
                  <div className="mt-4 rounded-xl bg-black/[0.03] p-3 text-xs leading-relaxed text-neutral-700 dark:bg-white/[0.06] dark:text-neutral-300">
                    <span className="font-semibold text-neutral-900 dark:text-white">Explanation: </span>
                    {question.explanation}
                  </div>
                )}

                <div className="mt-5 flex justify-end">
                  <button
                    type="button"
                    disabled={selected === null}
                    onClick={handleNext}
                    className="rounded-xl bg-apple-blue px-5 py-2 text-sm font-medium text-white shadow-apple-sm transition hover:bg-apple-blue/90 disabled:opacity-40"
                  >
                    {index + 1 < quiz.questions.length ? "Next Question" : "Finish Quiz"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
