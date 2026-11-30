import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DEMO_REPOS, getFixture } from "@/lib/fixtures";
import { GRADES } from "@/lib/grades";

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

export function DemoCryptCards() {
  const summaries = getSummaries();

  return (
    <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {summaries.map((s) => {
        const grade = GRADES[s.grade];
        return (
          <li key={`${s.owner}/${s.repo}`}>
            <Link
              href={`/crypt/${s.owner}/${s.repo}`}
              className="block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle focus-visible:ring-offset-2 focus-visible:ring-offset-void"
            >
              <Card className="h-full transition-colors duration-150 ease-[ease] hover:border-candle/40 hover:bg-raised hover:pumpkin-glow-md">
                <CardHeader>
                  <CardTitle className="font-mono text-base break-all">
                    {s.owner}/{s.repo}
                  </CardTitle>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Badge className="text-ash">{s.language}</Badge>
                    <Badge className={grade.className}>{grade.label}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-ash">{s.total} files mapped</p>
                  <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
                    <div>
                      <dt className="text-ash">Ghosts</dt>
                      <dd className="font-mono text-lg font-medium text-spectral">{s.ghosts}</dd>
                    </div>
                    <div>
                      <dt className="text-ash">Relics</dt>
                      <dd className="font-mono text-lg font-medium text-ember">{s.relics}</dd>
                    </div>
                    <div>
                      <dt className="text-ash">Tombstones</dt>
                      <dd className="font-mono text-lg font-medium text-moss">{s.tombstones}</dd>
                    </div>
                  </dl>
                </CardContent>
              </Card>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
