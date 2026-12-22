"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SplitAccordionItem {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  accentColor?: string;
  content: React.ReactNode;
}

interface CardSplitAccordionProps {
  items: SplitAccordionItem[];
  defaultOpenId?: string;
}

export function CardSplitAccordion({ items, defaultOpenId }: CardSplitAccordionProps) {
  const [openId, setOpenId] = useState<string | null>(defaultOpenId ?? items[0]?.id ?? null);

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id} className="apple-card overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenId(isOpen ? null : item.id)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-black/[0.025] dark:hover:bg-white/[0.04]"
            >
              <div className="flex items-center gap-3">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: item.accentColor ?? "#0071e3" }}
                />
                <div>
                  <p className="text-[14.5px] font-semibold tracking-subhead-tight text-[#1d1d1f] dark:text-white">
                    {item.title}
                  </p>
                  {item.subtitle && (
                    <p className="mt-0.5 text-[11.5px] text-apple-subtle-light dark:text-apple-subtle-dark tabular">
                      {item.subtitle}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3">
                {item.badge && (
                  <span className="rounded-full bg-[#f2f2f4] px-2.5 py-0.5 text-[11.5px] font-medium text-[#6e6e73] dark:bg-[#2c2c2e] dark:text-[#a1a1a6] tabular">
                    {item.badge}
                  </span>
                )}
                <ChevronDown
                  className={cn(
                    "h-4 w-4 text-neutral-400 transition-transform duration-200 ease-[cubic-bezier(0.32,0.72,0,1)]",
                    isOpen && "rotate-180 text-[#1d1d1f] dark:text-white"
                  )}
                />
              </div>
            </button>

            <div
              className={cn(
                "grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]",
                isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
              )}
            >
              <div className="overflow-hidden">
                <div className="border-t border-apple-border-light px-5 pb-3 pt-1 dark:border-apple-border-dark">
                  {item.content}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
