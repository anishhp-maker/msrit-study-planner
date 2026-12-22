"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Check, Plus, Trash2 } from "lucide-react";
import type { Priority, StudyTask } from "@/types";
import { SUBJECTS } from "@/data/mockData";

interface StudyPlannerCardProps {
  tasks: StudyTask[];
  onAddTask: (task: Omit<StudyTask, "id" | "completed">) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  compact?: boolean;
}

const PRIORITY_DOT: Record<Priority, string> = {
  high: "#ff3b30",
  medium: "#ff9500",
  low: "#34c759",
};

export function StudyPlannerCard({
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  compact = false,
}: StudyPlannerCardProps) {
  const [title, setTitle] = useState("");
  const [subjectCode, setSubjectCode] = useState(SUBJECTS[0].code);
  const [priority, setPriority] = useState<Priority>("medium");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onAddTask({
      title: trimmed,
      subjectCode,
      durationMins: 35,
      priority,
      dueLabel: "Today",
    });
    setTitle("");
  };

  const displayed = compact ? tasks.slice(0, 5) : tasks;

  return (
    <section className="apple-card p-[22px]">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-[15px] font-semibold tracking-subhead-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
          Today&apos;s Queue
        </h2>
        <span className="tabular text-xs font-medium text-apple-subtle-light dark:text-apple-subtle-dark">
          {tasks.filter((t) => !t.completed).length} remaining
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mb-2.5 flex flex-wrap gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New study task…"
          className="min-w-[170px] flex-1 rounded-[10px] bg-[#f2f2f4] px-3 py-2 text-[13px] text-[#1d1d1f] placeholder:text-[#8e8e93] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/35 dark:bg-[#2c2c2e] dark:text-white"
        />
        <select
          value={subjectCode}
          onChange={(e) => setSubjectCode(e.target.value)}
          className="rounded-[10px] bg-[#f2f2f4] px-2.5 py-2 text-[12.5px] text-[#1d1d1f] focus:outline-none dark:bg-[#2c2c2e] dark:text-white"
        >
          {SUBJECTS.map((s) => (
            <option key={s.id} value={s.code}>
              {s.code}
            </option>
          ))}
        </select>
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value as Priority)}
          className="rounded-[10px] bg-[#f2f2f4] px-2.5 py-2 text-[12.5px] text-[#1d1d1f] focus:outline-none dark:bg-[#2c2c2e] dark:text-white"
        >
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-[10px] bg-[#f2f2f4] px-3 py-2 text-[12.5px] font-medium text-[#1d1d1f] transition active:scale-95 hover:bg-black/10 dark:bg-[#2c2c2e] dark:text-white dark:hover:bg-white/15"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          Add
        </button>
      </form>

      <div className="divide-y divide-apple-border-light dark:divide-apple-border-dark">
        {displayed.map((task) => (
          <motion.div
            key={task.id}
            layout
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="group flex items-center gap-3 py-2.5"
          >
            <button
              type="button"
              onClick={() => onToggleTask(task.id)}
              className="flex flex-1 items-center gap-3 text-left"
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.6px] transition duration-150 ${
                  task.completed
                    ? "border-[#34c759] bg-[#34c759] text-white"
                    : "border-black/15 dark:border-white/25"
                }`}
              >
                {task.completed && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className={`truncate text-[13.5px] font-medium tracking-[-0.008em] ${
                    task.completed
                      ? "text-[#8e8e93] line-through"
                      : "text-[#1d1d1f] dark:text-[#f5f5f7]"
                  }`}
                >
                  {task.title}
                </p>
                <div className="tabular mt-0.5 flex items-center gap-2 text-[11.5px] text-apple-subtle-light dark:text-apple-subtle-dark">
                  <span
                    className="h-[7px] w-[7px] rounded-full"
                    style={{ backgroundColor: PRIORITY_DOT[task.priority] }}
                    title={`${task.priority} priority`}
                  />
                  <span>{task.subjectCode}</span>
                  <span>{task.durationMins} min</span>
                  <span>{task.dueLabel}</span>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onDeleteTask(task.id)}
              aria-label="Delete task"
              className="rounded-lg p-1.5 text-neutral-400 opacity-0 transition hover:bg-[#ff3b30]/10 hover:text-[#d70015] focus:opacity-100 group-hover:opacity-100 dark:hover:text-[#ff453a]"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
