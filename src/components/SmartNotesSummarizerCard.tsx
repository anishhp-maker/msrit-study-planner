"use client";

import { useState } from "react";

const SAMPLE_NOTES = `A pointer in C stores the memory address of another variable using & and accesses its value with *.
Dynamic heap memory is allocated via malloc or calloc and must be released with free().
Setting a freed pointer to NULL prevents dangling-pointer undefined behavior.`;

export function SmartNotesSummarizerCard() {
  const [notes, setNotes] = useState(SAMPLE_NOTES);
  const [summary, setSummary] = useState<string[]>([
    "Use & for address-of and * to dereference a pointer variable.",
    "Allocate heap blocks with malloc/calloc and release them via free().",
    "Reset freed pointers to NULL to avoid dangling-pointer bugs.",
  ]);

  const summarize = () => {
    const sentences = notes
      .split(/[.!?\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 10)
      .slice(0, 4);
    setSummary(sentences.length ? sentences : ["Enter a few sentences of lecture notes to summarize."]);
  };

  return (
    <section className="apple-card p-[22px]">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-[15px] font-semibold tracking-subhead-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
          Quick Notes
        </h2>
        <span className="text-xs font-medium text-apple-subtle-light dark:text-apple-subtle-dark">Key points</span>
      </div>

      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        rows={3}
        className="w-full resize-y rounded-[10px] bg-[#f2f2f4] p-3 text-[13px] leading-relaxed text-[#1d1d1f] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/35 dark:bg-[#2c2c2e] dark:text-[#f5f5f7]"
      />

      <div className="mt-2.5 flex justify-end">
        <button
          type="button"
          onClick={summarize}
          className="rounded-[9px] bg-[#f2f2f4] px-3 py-1.5 text-[12.5px] font-medium text-[#1d1d1f] transition active:scale-95 hover:bg-black/10 dark:bg-[#2c2c2e] dark:text-white dark:hover:bg-white/15"
        >
          Extract Points
        </button>
      </div>

      <ul className="mt-3 divide-y divide-apple-border-light dark:divide-apple-border-dark">
        {summary.map((point, idx) => (
          <li
            key={idx}
            className="relative py-2 pl-3.5 text-[13px] leading-snug text-[#6e6e73] before:absolute before:left-0 before:top-[15px] before:h-[5px] before:w-[5px] before:rounded-full before:bg-[#8e8e93] dark:text-[#a1a1a6]"
          >
            {point}
          </li>
        ))}
      </ul>
    </section>
  );
}
