"use client";

/**
 * Adapted from Kokonut UI "Save Status" (the autosave pill).
 *
 * @author: @kokonutui
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 *
 * Only the pill is kept. It no longer owns a textarea or an offline mode: the
 * app reports its own state ("editing", "saving" or "saved") and this shows it.
 */

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { cn } from "@/lib/utils";

export type SaveState =
  | { kind: "editing" }
  | { kind: "saving" }
  | { kind: "saved"; at: number; fresh: boolean };

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const NEUTRAL = "bg-zinc-100 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400";

export const ago = (at: number, now: number) => {
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 10) {
    return "just now";
  }
  if (s < 60) {
    return `${Math.floor(s / 5) * 5}s ago`;
  }
  return `${Math.floor(s / 60)}m ago`;
};

function pillLook(state: SaveState, now: number) {
  switch (state.kind) {
    case "saved":
      return {
        key: state.fresh ? "fresh" : "saved",
        tone: state.fresh
          ? "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
          : NEUTRAL,
        icon: <DrawnCheck />,
        label: state.fresh ? "Saved" : `Saved ${ago(state.at, now)}`,
      };
    case "saving":
      return {
        key: "saving",
        tone: "bg-sky-500/10 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
        icon: <Spinner />,
        label: "Saving",
      };
    default:
      return {
        key: "editing",
        tone: NEUTRAL,
        icon: <span className="size-1.5 rounded-full bg-current opacity-70" />,
        label: "Editing",
      };
  }
}

/** One pill whose width follows its words, so every state change glides. */
export default function SavePill({
  state,
  now,
  className,
}: {
  state: SaveState;
  now: number;
  className?: string;
}) {
  const look = pillLook(state, now);
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        aria-live="polite"
        className={cn(
          "flex h-8 items-center overflow-hidden px-3 font-medium text-[12.5px] transition-colors duration-300",
          look.tone,
          className
        )}
        layout
        role="status"
        style={{ borderRadius: 999 }}
        transition={{ type: "spring", stiffness: 500, damping: 40 }}
      >
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            className="flex items-center gap-1.5 whitespace-nowrap tabular-nums"
            exit={{ opacity: 0, y: -8, filter: "blur(2px)" }}
            initial={{ opacity: 0, y: 8, filter: "blur(2px)" }}
            key={look.key}
            layout="position"
            transition={{ duration: 0.2, ease: EASE_OUT }}
          >
            {look.icon}
            {look.label}
          </motion.span>
        </AnimatePresence>
      </motion.div>
    </MotionConfig>
  );
}

function Spinner() {
  return (
    <svg
      aria-hidden="true"
      className="size-3.5 animate-spin"
      fill="none"
      viewBox="0 0 14 14"
    >
      <circle
        cx={7}
        cy={7}
        opacity={0.25}
        r={5.5}
        stroke="currentColor"
        strokeWidth={2}
      />
      <path
        d="M7 1.5a5.5 5.5 0 0 1 5.5 5.5"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth={2}
      />
    </svg>
  );
}

function DrawnCheck() {
  return (
    <svg
      aria-hidden="true"
      className="size-3.5 text-emerald-500"
      fill="none"
      viewBox="0 0 14 14"
    >
      <motion.path
        animate={{ pathLength: 1 }}
        d="M2.8 7.3l2.7 2.6 5.7-5.8"
        initial={{ pathLength: 0 }}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        transition={{ duration: 0.25, delay: 0.1, ease: EASE_OUT }}
      />
    </svg>
  );
}
