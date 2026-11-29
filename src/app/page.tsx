import Link from "next/link";
import { SummonForm } from "@/components/summon-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DEMO_REPOS, getFixture } from "@/lib/fixtures";
import type { HauntingGrade } from "@/types";

const GRADES: Record<HauntingGrade, { label: string; className: string }> = {
  sanctified: { label: "Sanctified", className: "text-violet-400" },
  restless: { label: "Restless", className: "text-tomb" },
  haunted: { label: "Haunted", className: "text-cursed" },
  cursed: { label: "Cursed", className: "text-red-400" },
};

function getSummaries() {
  return DEMO_REPOS.map(({ owner, repo, language }) => {
    const data = getFixture(owner, repo);
    const nodes = data?.nodes ?? [];
    const count = (t: string) => nodes.filter((n) => n.type === t).length;
    return {
      owner,
      repo,
      language,
      grade: data?.hauntingGrade ?? "restless",
      total: nodes.length,
      ghosts: count("ghost"),
      relics: count("cursed-relic"),
      tombstones: count("tombstone"),
    };
  });
}

export default function Home() {
  const summaries = getSummaries();

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center px-4 py-12 sm:py-20">
      <section className="flex w-full flex-col items-center text-center">
        <h1 className="text-4xl font-bold tracking-tight text-bone sm:text-6xl">
          Codebase <span className="text-ghost">Crypt</span>
        </h1>
        <p className="mt-4 mb-8 max-w-xl text-base text-bone/80 sm:text-lg">
          Summon any GitHub repository and see which files haunt it: forgotten ghosts, cursed
          relics, and tombstones.
        </p>
        <SummonForm />
      </section>

      <section aria-labelledby="demo-heading" className="mt-16 w-full">
        <h2 id="demo-heading" className="mb-4 text-xl font-semibold text-bone">
          Or visit a demo crypt
        </h2>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {summaries.map((s) => {
            const grade = GRADES[s.grade];
            return (
              <li key={`${s.owner}/${s.repo}`}>
                <Link
                  href={`/crypt/${s.owner}/${s.repo}`}
                  className="block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ghost focus-visible:ring-offset-2 focus-visible:ring-offset-obsidian"
                >
                  <Card className="h-full transition-colors hover:border-ghost/60">
                    <CardHeader>
                      <CardTitle className="font-mono text-base break-all">
                        {s.owner}/{s.repo}
                      </CardTitle>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <Badge className="text-bone/80">{s.language}</Badge>
                        <Badge className={grade.className}>{grade.label}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-bone/80">{s.total} files mapped</p>
                      <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
                        <div>
                          <dt className="text-bone/80">Ghosts</dt>
                          <dd className="text-lg font-semibold text-ghost">{s.ghosts}</dd>
                        </div>
                        <div>
                          <dt className="text-bone/80">Relics</dt>
                          <dd className="text-lg font-semibold text-cursed">{s.relics}</dd>
                        </div>
                        <div>
                          <dt className="text-bone/80">Tombstones</dt>
                          <dd className="text-lg font-semibold text-tomb">{s.tombstones}</dd>
                        </div>
                      </dl>
                    </CardContent>
                  </Card>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
