"use client";

import { ArrowRight } from "lucide-react";
import { MotionButton } from "@/components/MotionButton";
import { SUBJECTS } from "@/data/mockData";

interface CIEExamReadinessCardProps {
  readinessPct: number;
  completedTopics: number;
  totalTopics: number;
  nextExamLabel: string;
  onOpenSyllabus?: () => void;
  onOpenAnalytics?: () => void;
  onStartQuiz: () => void;
}

export function CIEExamReadinessCard({
  readinessPct,
  completedTopics,
  totalTopics,
  nextExamLabel,
  onOpenSyllabus,
  onOpenAnalytics,
  onStartQuiz,
}: CIEExamReadinessCardProps) {
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (readinessPct / 100) * circumference;

  return (
    <section className="apple-card p-[22px]">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-[15px] font-semibold tracking-subhead-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
          CIE Readiness
        </h2>
        <span className="rounded-full bg-[#34c759]/12 px-2.5 py-0.5 text-[11.5px] font-medium text-[#248a3d] dark:text-[#30d158]">
          On track
        </span>
      </div>

      <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
        <div className="relative h-[116px] w-[116px] shrink-0">
          <svg className="h-[116px] w-[116px] -rotate-90" viewBox="0 0 110 110">
            <circle
              cx="55"
              cy="55"
              r={radius}
              stroke="currentColor"
              strokeWidth="7"
              fill="none"
              className="text-[rgba(118,118,128,0.14)] dark:text-[rgba(118,118,128,0.28)]"
            />
            <circle
              cx="55"
              cy="55"
              r={radius}
              stroke="#0071e3"
              strokeWidth="7"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className="transition-[stroke-dashoffset] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="tabular font-display text-[28px] font-semibold leading-none tracking-[-0.035em] text-[#1d1d1f] dark:text-[#f5f5f7]">
              {readinessPct}%
            </span>
            <span className="mt-1 text-[11px] text-apple-subtle-light dark:text-apple-subtle-dark">
              complete
            </span>
          </div>
        </div>

        <div className="flex-1">
          <p className="text-[13px] leading-relaxed text-[#6e6e73] dark:text-[#a1a1a6]">
            Next internal exam is{" "}
            <strong className="font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">{nextExamLabel}</strong>. You have
            completed <span className="tabular">{completedTopics}</span> of{" "}
            <span className="tabular">{totalTopics}</span> modules across {SUBJECTS.length} courses.
          </p>

          <div className="mt-3.5 flex flex-wrap gap-2">
            <MotionButton variant="secondary" size="sm" onClick={onOpenSyllabus ?? onStartQuiz}>
              Open Syllabus
            </MotionButton>
            <MotionButton variant="ghost" size="sm" onClick={onOpenAnalytics ?? onStartQuiz}>
              Analytics
              <ArrowRight className="h-3.5 w-3.5" />
            </MotionButton>
          </div>
        </div>
      </div>
    </section>
  );
}
