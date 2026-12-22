"use client";

import { motion } from "motion/react";
import { Moon, Sun } from "lucide-react";
import type { TabKey } from "@/types";

export type { TabKey };

interface NavbarProps {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

const NAV_ITEMS: { key: TabKey; label: string }[] = [
  { key: "overview", label: "Overview" },
  { key: "planner", label: "Planner" },
  { key: "checklist", label: "Syllabus" },
  { key: "tests", label: "Tests" },
  { key: "analytics", label: "Analytics" },
  { key: "campus", label: "Campus" },
];

export function Navbar({ activeTab, onTabChange, isDark, onToggleTheme }: NavbarProps) {
  return (
    <header className="apple-glass sticky top-0 z-40 border-b border-apple-border-light dark:border-apple-border-dark">
      <div className="mx-auto grid h-14 max-w-[1120px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-6">
        <div className="flex items-center gap-2.5 justify-self-start select-none">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1d1d1f] text-xs font-bold tracking-tighter text-[#f5f5f7] dark:bg-[#f5f5f7] dark:text-black">
            M
          </div>
          <span className="whitespace-nowrap text-sm font-semibold tracking-subhead-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
            Study Planner
          </span>
          <span className="hidden whitespace-nowrap text-xs text-apple-subtle-light dark:text-apple-subtle-dark sm:inline">
            MSRIT · Sem III
          </span>
        </div>

        <nav
          aria-label="Workspace sections"
          className="hidden items-center rounded-[11px] bg-[rgba(118,118,128,0.12)] p-[3px] dark:bg-[rgba(118,118,128,0.24)] md:flex"
        >
          {NAV_ITEMS.map(({ key, label }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onTabChange(key)}
                className={`relative rounded-lg px-3.5 py-1.5 text-[12.5px] tracking-tight transition-colors ${
                  active
                    ? "font-semibold text-[#1d1d1f] dark:text-white"
                    : "font-medium text-[#6e6e73] hover:text-[#1d1d1f] dark:text-[#a1a1a6] dark:hover:text-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="segmented-thumb"
                    transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
                    className="absolute inset-0 rounded-lg bg-white shadow-[0_1px_3px_rgba(0,0,0,0.08),0_0_0_0.5px_rgba(0,0,0,0.04)] dark:bg-[#3a3a3c] dark:shadow-[0_1px_4px_rgba(0,0,0,0.45)]"
                  />
                )}
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label="Toggle appearance"
          className="flex h-8 w-8 items-center justify-center justify-self-end rounded-full text-[#6e6e73] transition active:scale-90 hover:bg-black/5 hover:text-[#1d1d1f] dark:text-[#a1a1a6] dark:hover:bg-white/10 dark:hover:text-white"
        >
          {isDark ? <Sun className="h-4 w-4" strokeWidth={1.75} /> : <Moon className="h-4 w-4" strokeWidth={1.75} />}
        </button>
      </div>

      <div className="flex gap-1.5 overflow-x-auto px-4 pb-2.5 md:hidden">
        {NAV_ITEMS.map(({ key, label }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onTabChange(key)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                active
                  ? "bg-white font-semibold text-[#1d1d1f] shadow-apple-sm dark:bg-[#3a3a3c] dark:text-white"
                  : "text-[#6e6e73] dark:text-[#a1a1a6]"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
