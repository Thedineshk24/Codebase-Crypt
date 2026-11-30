import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DEMO_REPOS, getFixture } from "@/lib/fixtures";
import { GRADES } from "@/lib/grades";

function getSummaries() {
  return DEMO_REPOS.map((demo) => {
    const { owner, repo, language } = demo
    const featured = 'featured' in demo && demo.featured
    const data = getFixture(owner, repo);
    const nodes = data?.nodes ?? [];
    const count = (t: string) => nodes.filter((n) => n.type === t).length;
    return {
      owner,
      repo,
      language,
      featured,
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
    <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
      {summaries.map((s) => {
        const grade = GRADES[s.grade];
        const href =
          s.featured
            ? `/crypt/${s.owner}/${s.repo}?file=${encodeURIComponent('src/checkout.ts')}&filter=cursed-relic`
            : `/crypt/${s.owner}/${s.repo}`;
        return (
          <li key={`${s.owner}/${s.repo}`} className={s.featured ? 'md:col-span-2 xl:col-span-1' : undefined}>
            <Link
              href={href}
              className="group block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle focus-visible:ring-offset-2 focus-visible:ring-offset-void"
            >
              <Card className="h-full overflow-hidden border-candle/15 transition-[border-color,box-shadow,background-color] duration-150 ease-[ease] group-hover:border-candle/45 group-hover:bg-raised group-hover:pumpkin-glow-md">
                <div aria-hidden className="haunt-stripe h-1.5 w-full opacity-85" />
                <CardHeader className="gap-2 pt-5">
                  {s.featured && (
                    <Badge className="w-fit border-candle/50 text-candle">Story crypt</Badge>
                  )}
                  <CardTitle className="font-mono text-base break-all text-bone group-hover:text-candle">
                    {s.owner}/{s.repo}
                  </CardTitle>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="text-ash">{s.language}</Badge>
                    <Badge className={grade.className}>{grade.label}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-ash">{s.total} files mapped</p>
                  <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-bone/10 bg-void/40 p-3 text-center text-sm">
                    <div>
                      <dt className="text-xs tracking-wide text-ash uppercase">Ghosts</dt>
                      <dd className="mt-1 font-mono text-xl font-medium text-spectral">{s.ghosts}</dd>
                    </div>
                    <div>
                      <dt className="text-xs tracking-wide text-ash uppercase">Relics</dt>
                      <dd className="mt-1 font-mono text-xl font-medium text-ember">{s.relics}</dd>
                    </div>
                    <div>
                      <dt className="text-xs tracking-wide text-ash uppercase">Tombs</dt>
                      <dd className="mt-1 font-mono text-xl font-medium text-moss">{s.tombstones}</dd>
                    </div>
                  </dl>
                  <p className="mt-4 text-sm font-medium text-candle opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                    Enter crypt →
                  </p>
                </CardContent>
              </Card>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
