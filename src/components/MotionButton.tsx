"use client";

import { motion, type HTMLMotionProps } from "motion/react";
import { cn } from "@/lib/utils";

interface MotionButtonProps extends HTMLMotionProps<"button"> {
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md";
}

export function MotionButton({
  className,
  variant = "primary",
  size = "md",
  children,
  ...props
}: MotionButtonProps) {
  return (
    <motion.button
      whileHover={{ scale: 1.015 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 500, damping: 32 }}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-apple-blue/40 disabled:pointer-events-none disabled:opacity-50",
        size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm",
        variant === "primary" && "bg-apple-blue text-white shadow-apple-sm hover:bg-apple-blue/90",
        variant === "secondary" &&
          "border border-apple-border-light bg-white text-neutral-900 hover:bg-neutral-50 dark:border-apple-border-dark dark:bg-apple-card-secondaryDark dark:text-white dark:hover:bg-apple-card-tertiaryDark",
        variant === "ghost" &&
          "text-neutral-600 hover:bg-black/5 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white",
        className
      )}
      {...props}
    >
      {children}
    </motion.button>
  );
}
