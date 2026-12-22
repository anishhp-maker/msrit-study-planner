"use client";

import { Sparkles, X } from "lucide-react";

interface TabGuideCardProps {
  title: string;
  description: string;
  onDismiss?: () => void;
}

export function TabGuideCard({ title, description, onDismiss }: TabGuideCardProps) {
  return (
    <div className="mb-5 flex items-start justify-between gap-4 rounded-2xl border border-apple-blue/15 bg-apple-blue/[0.06] px-4 py-3 dark:border-apple-blue/25 dark:bg-apple-blue/10">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-apple-blue/15 text-apple-blue">
          <Sparkles className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm font-semibold text-neutral-900 dark:text-white">{title}</p>
          <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">{description}</p>
        </div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss guide"
          className="rounded-lg p-1 text-neutral-400 transition hover:bg-black/5 hover:text-neutral-700 dark:hover:bg-white/10 dark:hover:text-neutral-200"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
