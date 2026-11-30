"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { HalloweenPumpkin } from "@/components/HalloweenDecor";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type ErrorKind = "not_found" | "rate_limited" | "error";

interface ErrorCardProps {
  kind: ErrorKind;
  owner: string;
  repo: string;
  message?: string;
  demos: ReactNode;
  onRetry?: () => void;
}

const COPY: Record<ErrorKind, { headline: string; body: string }> = {
  not_found: {
    headline: "This crypt does not exist",
    body: "That repository doesn't exist, or it is private. Check the spelling of the owner and repo name. Private repositories aren't supported in v1.",
  },
  rate_limited: {
    headline: "The spirits are exhausted",
    body: "GitHub's API rate limit was reached. Try one of the demo crypts below instead. The deployment's GITHUB_TOKEN raises this limit.",
  },
  error: {
    headline: "The ritual failed",
    body: "Something went wrong while reaching GitHub.",
  },
};

export function ErrorCard({ kind, owner, repo, message, demos, onRetry }: ErrorCardProps) {
  const { headline, body } = COPY[kind];

  return (
    <main className="halloween-sky mx-auto flex w-full max-w-6xl flex-1 flex-col items-center gap-14 px-4 py-14 sm:py-20">
      <Card className="w-full max-w-xl overflow-hidden border-ember/30 text-bone pumpkin-glow-sm">
        <div aria-hidden className="haunt-stripe h-1.5 w-full opacity-80" />
        <CardHeader className="gap-3">
          <HalloweenPumpkin className="size-10" />
          <CardTitle className="type-display text-3xl text-bone sm:text-4xl">{headline}</CardTitle>
          <p className="font-mono text-base break-all text-ash">
            {owner}/{repo}
          </p>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="flex flex-col gap-2 text-base text-bone">
            <p>{body}</p>
            {kind === "error" && message ? (
              <p className="font-mono text-sm break-words text-ash">{message}</p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {onRetry ? <Button onClick={onRetry}>Try again</Button> : null}
            <Link href="/" className={cn(buttonVariants({ variant: "outline" }))}>
              Back to the crypt gates
            </Link>
          </div>
        </CardContent>
      </Card>

      <section aria-labelledby="error-demo-heading" className="w-full">
        <h2 id="error-demo-heading" className="type-display mb-6 text-3xl text-bone sm:text-4xl">
          Explore a demo crypt instead
        </h2>
        {demos}
      </section>
    </main>
  );
}
