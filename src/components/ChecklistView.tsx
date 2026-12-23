"use client";

import { motion } from "motion/react";
import { Check, Clock } from "lucide-react";
import type { ChecklistTopic } from "@/types";
import { SUBJECTS } from "@/data/mockData";
import { CardSplitAccordion } from "@/components/card-split-accordian";

interface ChecklistViewProps {
  checklist: ChecklistTopic[];
  onToggleTopic: (id: string) => void;
}

export function ChecklistView({ checklist, onToggleTopic }: ChecklistViewProps) {
  const accordionItems = SUBJECTS.map((subject) => {
    const topics = checklist.filter((t) => t.subjectId === subject.id);
    const doneCount = topics.filter((t) => t.completed).length;
    const pct = Math.round((doneCount / Math.max(1, topics.length)) * 100);

    return {
      id: subject.id,
      title: `${subject.code} — ${subject.name}`,
      subtitle: `${subject.credits} Credits · Attendance ${subject.attendance}% · Next Exam ${subject.examDate}`,
      badge: `${doneCount}/${topics.length} (${pct}%)`,
      accentColor: subject.color,
      content: (
        <div className="space-y-2">
          {topics.map((topic) => (
            <button
              key={topic.id}
              type="button"
              onClick={() => onToggleTopic(topic.id)}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-apple-border-light bg-black/[0.015] px-3.5 py-2.5 text-left transition hover:bg-black/[0.03] dark:border-apple-border-dark dark:bg-white/[0.03] dark:hover:bg-white/[0.05]"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                    topic.completed
                      ? "border-apple-green bg-apple-green text-white"
                      : "border-neutral-300 dark:border-neutral-600"
                  }`}
                >
                  {topic.completed && <Check className="h-3 w-3" />}
                </span>
                <div>
                  <p
                    className={`text-sm font-medium ${
                      topic.completed
                        ? "text-neutral-400 line-through dark:text-neutral-500"
                        : "text-neutral-900 dark:text-white"
                    }`}
                  >
                    Module {topic.moduleNumber}: {topic.title}
                  </p>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-apple-subtle-light dark:text-apple-subtle-dark">
                <Clock className="h-3 w-3" />
                {topic.estimatedMins}m
              </span>
            </button>
          ))}
        </div>
      ),
    };
  });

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
            Syllabus Checklist
          </h2>
          <p className="text-sm text-apple-subtle-light dark:text-apple-subtle-dark">
            Track module mastery across Maths, Physics, Soft Skills, and C-Programming.
          </p>
        </div>
      </div>

      <CardSplitAccordion items={accordionItems} defaultOpenId={SUBJECTS[0].id} />
    </motion.div>
  );
}
