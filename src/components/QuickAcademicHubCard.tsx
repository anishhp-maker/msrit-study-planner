"use client";

import type { TabKey } from "@/types";
import { SUBJECTS } from "@/data/mockData";

interface QuickAcademicHubCardProps {
  onNavigate?: (tab: TabKey) => void;
}

export function QuickAcademicHubCard(_props: QuickAcademicHubCardProps) {
  const avgAttendance = Math.round(SUBJECTS.reduce((acc, s) => acc + s.attendance, 0) / SUBJECTS.length);
  const avgCie = (
    SUBJECTS.reduce((acc, s) => acc + (s.cie1 + s.cie2) / 2, 0) / SUBJECTS.length
  ).toFixed(1);
  const totalCredits = SUBJECTS.reduce((acc, s) => acc + s.credits, 0);

  return (
    <section className="apple-card p-[22px]">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-[15px] font-semibold tracking-subhead-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
          Academic Summary
        </h2>
        <span className="text-xs font-medium text-apple-subtle-light dark:text-apple-subtle-dark">Sem I</span>
      </div>

      <div className="grid grid-cols-2">
        <div className="border-b border-r border-apple-border-light pb-3.5 pr-4 pt-0.5 dark:border-apple-border-dark">
          <p className="text-xs text-[#6e6e73] dark:text-[#a1a1a6]">Avg CIE Score</p>
          <p className="tabular mt-0.5 text-2xl font-semibold tracking-[-0.03em] text-[#1d1d1f] dark:text-[#f5f5f7]">
            {avgCie}
          </p>
          <p className="mt-0.5 text-[11.5px] text-apple-subtle-light dark:text-apple-subtle-dark">out of 30</p>
        </div>

        <div className="border-b border-apple-border-light pb-3.5 pl-4 pt-0.5 dark:border-apple-border-dark">
          <p className="text-xs text-[#6e6e73] dark:text-[#a1a1a6]">Attendance</p>
          <p className="tabular mt-0.5 text-2xl font-semibold tracking-[-0.03em] text-[#1d1d1f] dark:text-[#f5f5f7]">
            {avgAttendance}%
          </p>
          <p className="mt-0.5 text-[11.5px] text-apple-subtle-light dark:text-apple-subtle-dark">
            above 85% target
          </p>
        </div>

        <div className="border-r border-apple-border-light pb-0.5 pr-4 pt-3.5 dark:border-apple-border-dark">
          <p className="text-xs text-[#6e6e73] dark:text-[#a1a1a6]">Study Streak</p>
          <p className="tabular mt-0.5 text-2xl font-semibold tracking-[-0.03em] text-[#1d1d1f] dark:text-[#f5f5f7]">
            9 days
          </p>
          <p className="mt-0.5 text-[11.5px] text-apple-subtle-light dark:text-apple-subtle-dark">best: 14 days</p>
        </div>

        <div className="pb-0.5 pl-4 pt-3.5">
          <p className="text-xs text-[#6e6e73] dark:text-[#a1a1a6]">Core Credits</p>
          <p className="tabular mt-0.5 text-2xl font-semibold tracking-[-0.03em] text-[#1d1d1f] dark:text-[#f5f5f7]">
            {totalCredits}
          </p>
          <p className="mt-0.5 text-[11.5px] text-apple-subtle-light dark:text-apple-subtle-dark">
            {SUBJECTS.length} active courses
          </p>
        </div>
      </div>
    </section>
  );
}
