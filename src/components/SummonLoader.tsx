"use client";

import { useEffect, useState } from "react";
import { HalloweenGate, HalloweenPumpkin } from "@/components/HalloweenDecor";

const MESSAGES = [
  "Unearthing file tree…",
  "Reading commit spirits…",
  "Lighting the jack-o'-lanterns…",
  "Calculating curses…",
  "Mapping the crypt…",
];

export function SummonLoader({ owner, repo }: { owner: string; repo: string }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((i) => {
        if (i >= MESSAGES.length - 1) {
          clearInterval(id);
          return i;
        }
        return i + 1;
      });
    }, 1500);
    return () => clearInterval(id);
  }, []);

  return (
    <main className="halloween-sky flex min-h-screen flex-1 items-center justify-center px-4">
      <div className="relative flex w-full max-w-lg flex-col items-center gap-5 overflow-hidden rounded-2xl border border-candle/30 bg-stone px-8 py-12 text-center pumpkin-glow-md surface-highlight">
        <div aria-hidden className="haunt-stripe absolute inset-x-0 top-0 h-1.5 opacity-80" />
        <HalloweenPumpkin className="crypt-candle-flicker size-16" />
        <HalloweenGate className="h-16 w-full max-w-xs opacity-70" />
        <p className="font-mono text-lg break-all text-bone sm:text-xl">
          {owner}/{repo}
        </p>
        <p role="status" aria-live="polite" className="shimmer text-base">
          {MESSAGES[index]}
        </p>
        <div
          aria-hidden
          className="mt-2 h-1.5 w-48 overflow-hidden rounded-full bg-void"
        >
          <div
            className="h-full rounded-full bg-candle transition-[width] duration-500 ease-out"
            style={{ width: `${((index + 1) / MESSAGES.length) * 100}%` }}
          />
        </div>
      </div>
    </main>
  );
}
