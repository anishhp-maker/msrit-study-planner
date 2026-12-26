"use client";

interface QuickAcademicHubCardProps {
  completedTests: number;
  completedTasks: number;
  totalTasks: number;
  completedTopics: number;
  totalTopics: number;
  totalCredits: number;
}

export function QuickAcademicHubCard({
  completedTests,
  completedTasks,
  totalTasks,
  completedTopics,
  totalTopics,
  totalCredits,
}: QuickAcademicHubCardProps) {
  return (
    <section className="apple-card p-[22px]">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-[15px] font-semibold tracking-subhead-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
          Academic Activity
        </h2>
        <span className="text-xs font-medium text-apple-subtle-light dark:text-apple-subtle-dark">Live totals</span>
      </div>

      <div className="grid grid-cols-2">
        <div className="border-b border-r border-apple-border-light pb-3.5 pr-4 pt-0.5 dark:border-apple-border-dark">
          <p className="text-xs text-[#6e6e73] dark:text-[#a1a1a6]">Tests Completed</p>
          <p className="tabular mt-0.5 text-2xl font-semibold tracking-[-0.03em] text-[#1d1d1f] dark:text-[#f5f5f7]">
            {completedTests}
          </p>
          <p className="mt-0.5 text-[11.5px] text-apple-subtle-light dark:text-apple-subtle-dark">Saved attempts</p>
        </div>

        <div className="border-b border-apple-border-light pb-3.5 pl-4 pt-0.5 dark:border-apple-border-dark">
          <p className="text-xs text-[#6e6e73] dark:text-[#a1a1a6]">Tasks Completed</p>
          <p className="tabular mt-0.5 text-2xl font-semibold tracking-[-0.03em] text-[#1d1d1f] dark:text-[#f5f5f7]">
            {completedTasks}/{totalTasks}
          </p>
          <p className="mt-0.5 text-[11.5px] text-apple-subtle-light dark:text-apple-subtle-dark">Planner progress</p>
        </div>

        <div className="border-r border-apple-border-light pb-0.5 pr-4 pt-3.5 dark:border-apple-border-dark">
          <p className="text-xs text-[#6e6e73] dark:text-[#a1a1a6]">Topics Completed</p>
          <p className="tabular mt-0.5 text-2xl font-semibold tracking-[-0.03em] text-[#1d1d1f] dark:text-[#f5f5f7]">
            {completedTopics}/{totalTopics}
          </p>
          <p className="mt-0.5 text-[11.5px] text-apple-subtle-light dark:text-apple-subtle-dark">Syllabus progress</p>
        </div>

        <div className="pb-0.5 pl-4 pt-3.5">
          <p className="text-xs text-[#6e6e73] dark:text-[#a1a1a6]">Core Credits</p>
          <p className="tabular mt-0.5 text-2xl font-semibold tracking-[-0.03em] text-[#1d1d1f] dark:text-[#f5f5f7]">
            {totalCredits}
          </p>
          <p className="mt-0.5 text-[11.5px] text-apple-subtle-light dark:text-apple-subtle-dark">Across active subjects</p>
        </div>
      </div>
    </section>
  );
}
