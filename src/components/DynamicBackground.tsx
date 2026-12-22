"use client";

export function DynamicBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-96 bg-gradient-to-b from-white/55 to-transparent dark:from-white/[0.035] dark:to-transparent"
    />
  );
}
