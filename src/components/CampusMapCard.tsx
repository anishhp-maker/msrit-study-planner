"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Clock, MapPin } from "lucide-react";
import { CAMPUS_BUILDINGS } from "@/data/mockData";

export function CampusMapCard() {
  const [selectedId, setSelectedId] = useState(CAMPUS_BUILDINGS[1].id);
  const selected = CAMPUS_BUILDINGS.find((b) => b.id === selectedId) ?? CAMPUS_BUILDINGS[0];

  return (
    <div className="apple-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-apple-subtle-light dark:text-apple-subtle-dark">
            MSRIT Wayfinder
          </p>
          <h3 className="mt-1 font-display text-lg font-semibold tracking-subhead-tight text-neutral-900 dark:text-white">
            Interactive Campus Map
          </h3>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-apple-teal/10 px-2.5 py-1 text-[11px] font-medium text-apple-teal">
          <MapPin className="h-3.5 w-3.5" />
          Mathikere Campus
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="relative h-64 overflow-hidden rounded-2xl border border-apple-border-light bg-gradient-to-br from-[#e8f2ff] via-[#f5f7fa] to-[#e9f7f2] dark:border-apple-border-dark dark:from-[#121c29] dark:via-[#16181c] dark:to-[#11211c] lg:col-span-3">
          {/* Stylized campus pathways */}
          <svg className="absolute inset-0 h-full w-full opacity-40" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M10 32 Q 50 22, 90 36" stroke="#007AFF" strokeWidth="1.2" fill="none" strokeDasharray="3 2" />
            <path d="M20 75 Q 50 55, 80 68" stroke="#34C759" strokeWidth="1.2" fill="none" strokeDasharray="3 2" />
            <path d="M38 15 L 40 85" stroke="#8E8E93" strokeWidth="0.9" fill="none" />
          </svg>

          {CAMPUS_BUILDINGS.map((b) => {
            const active = b.id === selected.id;
            return (
              <motion.button
                key={b.id}
                type="button"
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedId(b.id)}
                style={{ left: `${b.x}%`, top: `${b.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold shadow-apple-md transition ${
                  active
                    ? "z-10 bg-apple-blue text-white ring-4 ring-apple-blue/25"
                    : "bg-white text-neutral-800 hover:bg-neutral-50 dark:bg-apple-card-secondaryDark dark:text-white"
                }`}
              >
                {b.code}
              </motion.button>
            );
          })}
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-apple-border-light bg-black/[0.015] p-4 dark:border-apple-border-dark dark:bg-white/[0.03] lg:col-span-2">
          <div>
            <span className="rounded-full bg-apple-blue/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-apple-blue">
              {selected.category}
            </span>
            <h4 className="mt-2 font-display text-base font-semibold text-neutral-900 dark:text-white">
              {selected.name}
            </h4>
            <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
              {selected.description}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {selected.highlights.map((h) => (
                <span
                  key={h}
                  className="rounded-lg bg-white px-2 py-1 text-[11px] font-medium text-neutral-700 shadow-apple-sm dark:bg-apple-card-secondaryDark dark:text-neutral-200"
                >
                  {h}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-center gap-1.5 text-xs text-apple-subtle-light dark:text-apple-subtle-dark">
            <Clock className="h-3.5 w-3.5" />
            <span>Open: {selected.hours}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
