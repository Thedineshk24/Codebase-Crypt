"use client";

import { useEffect, useState } from "react";
import { HalloweenPumpkin } from "@/components/HalloweenDecor";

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
      <div className="relative flex w-full max-w-md flex-col items-center gap-4 rounded-xl border border-candle/25 bg-stone px-6 py-10 text-center surface-highlight">
        <HalloweenPumpkin className="crypt-candle-flicker size-14" />
        <p className="font-mono text-lg break-all text-bone sm:text-xl">
          {owner}/{repo}
        </p>
        <p role="status" aria-live="polite" className="shimmer text-base">
          {MESSAGES[index]}
        </p>
      </div>
    </main>
  );
}
