import { DemoCryptCards } from "@/components/DemoCryptCards";
import {
  HalloweenBat,
  HalloweenGate,
  HalloweenMoon,
  HalloweenPumpkin,
} from "@/components/HalloweenDecor";
import { HeroCryptPreview } from "@/components/HeroCryptPreview";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { SummonForm } from "@/components/summon-form";

const HAUNTINGS = [
  {
    name: "Ghost",
    color: "text-spectral border-spectral/40",
    glow: "crypt-glow crypt-glow-spectral",
    body: "Nothing else references it, and nobody has touched it lately — likely dead code waiting in the dark.",
    metric: "0 inbound refs + stale edits",
  },
  {
    name: "Cursed Relic",
    color: "text-ember border-ember/40",
    glow: "crypt-glow crypt-glow-ember",
    body: "Changes often and carries a high Haunting Score: the file most likely to break next.",
    metric: "High score + hot commits",
  },
  {
    name: "Tombstone",
    color: "text-moss border-moss/40",
    glow: "",
    body: "Going stale or piled with TODO/FIXME debt, but not severe enough to be a Cursed Relic.",
    metric: "Age + TODO debt",
  },
] as const;

const RITUAL = [
  {
    step: "01",
    title: "Summon",
    body: "Paste a public GitHub URL. We map the tree, follow references where a detector exists, and score each file.",
  },
  {
    step: "02",
    title: "Inspect",
    body: "Filter Ghosts, Relics, and Tombstones. Open any file for metrics, reasons, and inbound refs.",
  },
  {
    step: "03",
    title: "Exorcise",
    body: "Generate a Kiro spec bundle — requirements, design, and tasks — ready to drop into `.kiro/specs/`.",
  },
] as const;

export default function Home() {
  return (
    <div className="halloween-sky flex min-h-full flex-1 flex-col">
      <SiteHeader />

      <main className="relative flex-1 overflow-x-hidden">
        {/* Static atmosphere only — infinite fog/bat/flicker loops were AI slop + jank. */}
        <div aria-hidden className="halloween-fog absolute inset-x-0 top-[28rem] h-80 opacity-70" />
        <HalloweenMoon className="pointer-events-none absolute top-16 right-16 hidden size-28 opacity-70 sm:block" />
        <HalloweenBat className="pointer-events-none absolute top-28 left-20 hidden size-16 text-ash/50 sm:block" />

        {/* Hero — intentionally tall */}
        <section
          id="summon"
          className="relative z-10 mx-auto flex min-h-[70svh] w-full max-w-6xl flex-col items-center justify-center px-4 py-12 text-center sm:min-h-[88vh] sm:px-6 sm:py-28"
        >
          <div className="mb-6 flex max-w-full items-center gap-2 rounded-full border border-candle/35 bg-stone/80 px-3 py-1.5 text-center text-[11px] font-medium tracking-[0.12em] text-candle uppercase sm:px-4 sm:text-xs sm:tracking-[0.14em]">
            <HalloweenPumpkin className="size-5 shrink-0" />
            Kiroween costume contest
          </div>
          <h1 className="type-display max-w-4xl text-balance text-5xl text-bone sm:text-7xl lg:text-8xl">
            Walk any repo as a{" "}
            <span className="text-candle">haunted crypt</span>
          </h1>
          <p className="mt-7 mb-4 max-w-2xl text-base text-ash sm:text-xl">
            Summon a public GitHub repository and see which files haunt it. Light means debt:
            forgotten Ghosts, cursed Relics, and mossy Tombstones — never decoration without a number.
          </p>
          <HalloweenGate className="mb-10 h-20 w-full max-w-md opacity-80 sm:h-28" />
          <SummonForm />
          <HeroCryptPreview />
          <p className="mt-8 text-sm text-ash">
            Prefer a guided tour?{" "}
            <a href="#demos" className="text-candle underline-offset-4 hover:underline">
              Jump to demo crypts
            </a>
            .
          </p>
        </section>

        {/* Grades strip */}
        <section
          aria-labelledby="grades-heading"
          className="relative z-10 border-y border-bone/10 bg-void/50"
        >
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
            <h2 id="grades-heading" className="type-display text-3xl text-bone sm:text-4xl">
              Haunting Grades for the whole crypt
            </h2>
            <p className="mt-3 max-w-2xl text-ash">
              A repository earns one grade from the share of files that are Hauntings — never a label on a single file.
            </p>
            <dl className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { grade: "Sanctified", hint: "Almost no Hauntings", className: "text-ash border-bone/20" },
                { grade: "Restless", hint: "A few restless files", className: "text-moss border-moss/35" },
                { grade: "Haunted", hint: "Debt is widespread", className: "text-candle border-candle/40" },
                { grade: "Cursed", hint: "The crypt is overrun", className: "text-ember border-ember/40" },
              ].map((g) => (
                <div
                  key={g.grade}
                  className={`rounded-xl border bg-stone/70 px-4 py-4 surface-highlight ${g.className}`}
                >
                  <dt className="type-display text-2xl">{g.grade}</dt>
                  <dd className="mt-1 text-sm text-ash">{g.hint}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Hauntings legend */}
        <section
          id="hauntings"
          aria-labelledby="hauntings-heading"
          className="relative z-10 border-y border-bone/10 bg-stone/35"
        >
          <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <p className="mb-3 font-mono text-xs tracking-[0.16em] text-candle uppercase">
              The denizens
            </p>
            <h2 id="hauntings-heading" className="type-display max-w-3xl text-4xl text-bone sm:text-5xl">
              Three Hauntings. Each one is a real maintenance signal.
            </h2>
            <p className="mt-4 max-w-2xl text-base text-ash sm:text-lg">
              Healthy files stay unlit stone. Only problems emit light on the Crypt map.
            </p>
            <ul className="mt-12 grid gap-5 md:grid-cols-3">
              {HAUNTINGS.map((h) => (
                <li
                  key={h.name}
                  className={`rounded-2xl border bg-raised/80 p-6 surface-highlight ${h.color} ${h.glow}`}
                >
                  <h3 className="type-display text-3xl">{h.name}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-bone/90">{h.body}</p>
                  <p className="mt-5 font-mono text-xs tracking-wide text-ash uppercase">
                    {h.metric}
                  </p>
                </li>
              ))}
            </ul>

            <div className="mt-14 border-t border-bone/10 pt-10">
              <h3 className="type-display text-3xl text-bone sm:text-4xl">
                A Ghost only where a detector can prove it
              </h3>
              <p className="mt-3 max-w-2xl text-ash">
                Some languages name the file they use. Others call a type and never import the file.
                We follow both. If a language has no detector, the Crypt says so and marks no Ghosts.
              </p>
              <dl className="mt-8 grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-bone/10 bg-void/40 px-5 py-5">
                  <dt className="font-mono text-xs tracking-[0.14em] text-spectral uppercase">Import graph</dt>
                  <dd className="mt-2 text-sm leading-relaxed text-bone">
                    JavaScript and TypeScript, Python, Go, Rust, PHP, Dart, Ruby, and C/C++ headers.
                  </dd>
                </div>
                <div className="rounded-2xl border border-bone/10 bg-void/40 px-5 py-5">
                  <dt className="font-mono text-xs tracking-[0.14em] text-spectral uppercase">Name search</dt>
                  <dd className="mt-2 text-sm leading-relaxed text-bone">
                    Java, Kotlin, C#, Swift, Scala, Elixir, and Rails app code.
                  </dd>
                </div>
              </dl>
              <p className="mt-4 max-w-2xl text-sm text-ash">
                Go counts a whole package, and <span className="font-mono text-bone/80">package main</span> is never a Ghost.
                C and C++ source files are never Ghosts. Rails controllers, jobs, mailers, and channels are never Ghosts.
              </p>
            </div>
          </div>
        </section>

        {/* Ritual */}
        <section
          id="ritual"
          aria-labelledby="ritual-heading"
          className="relative z-10 mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-28"
        >
          <p className="mb-3 font-mono text-xs tracking-[0.16em] text-candle uppercase">
            The ritual
          </p>
          <h2 id="ritual-heading" className="type-display max-w-3xl text-4xl text-bone sm:text-5xl">
            From Summon to Exorcise in three steps
          </h2>
          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {RITUAL.map((r) => (
              <li
                key={r.step}
                className="relative overflow-hidden rounded-2xl border border-candle/20 bg-stone/70 p-6 pumpkin-glow-sm surface-highlight"
              >
                <span className="type-display text-5xl text-candle/35">{r.step}</span>
                <h3 className="type-display mt-3 text-3xl text-bone">{r.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-ash">{r.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Demos */}
        <section
          id="demos"
          aria-labelledby="demo-heading"
          className="relative z-10 border-t border-bone/10 bg-void/40"
        >
          <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <p className="mb-3 font-mono text-xs tracking-[0.16em] text-candle uppercase">
              Open a door
            </p>
            <h2 id="demo-heading" className="type-display text-4xl text-bone sm:text-5xl">
              Or visit a demo crypt
            </h2>
            <p className="mt-4 mb-10 max-w-2xl text-base text-ash sm:text-lg">
              Pre-mapped fixtures load instantly — no GitHub token required. The haunted-checkout
              story crypt includes a Séance: scrub twelve weeks and watch Hauntings ignite.
            </p>
            <DemoCryptCards />
          </div>
        </section>

        {/* Closing CTA */}
        <section className="relative z-10 mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
          <div className="overflow-hidden rounded-3xl border border-candle/30 bg-raised px-6 py-12 text-center pumpkin-glow-lg surface-highlight sm:px-12 sm:py-16">
            <HalloweenPumpkin className="mx-auto mb-5 size-14" />
            <h2 className="type-display text-4xl text-bone sm:text-5xl">
              Ready to light the jack-o&apos;-lanterns?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-ash">
              Drop a repo above, or step into Express, FastAPI, or React and see the Crypt in under a
              minute.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <a
                href="#summon"
                className="inline-flex h-12 items-center justify-center rounded-md bg-candle px-6 text-base font-semibold text-void transition-transform duration-150 ease-out active:scale-[0.97] hover:bg-candle/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle"
              >
                Back to Summon
              </a>
              <a
                href="#demos"
                className="inline-flex h-12 items-center justify-center rounded-md border border-bone/20 bg-stone px-6 text-base font-medium text-bone transition-colors duration-150 hover:border-bone/35 hover:bg-void focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-candle"
              >
                Browse demos
              </a>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
