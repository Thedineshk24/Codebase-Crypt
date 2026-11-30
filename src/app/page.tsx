import { DemoCryptCards } from "@/components/DemoCryptCards";
import { HalloweenBat, HalloweenMoon, HalloweenPumpkin } from "@/components/HalloweenDecor";
import { SummonForm } from "@/components/summon-form";

export default function Home() {
  return (
    <main className="halloween-sky relative mx-auto flex w-full max-w-5xl flex-1 flex-col items-center overflow-hidden px-4 py-12 sm:py-20">
      <div aria-hidden className="halloween-fog crypt-fog-drift absolute inset-x-0 bottom-0 h-64" />
      <HalloweenMoon className="crypt-candle-flicker pointer-events-none absolute top-6 right-6 size-16 opacity-80 sm:top-10 sm:right-12 sm:size-24" />
      <HalloweenBat className="crypt-bat-drift pointer-events-none absolute top-24 left-6 size-10 opacity-70 sm:left-16 sm:size-14" />
      <HalloweenBat
        className="crypt-bat-drift pointer-events-none absolute top-40 right-1/4 size-8 opacity-50 [animation-delay:1.2s]"
      />

      <section className="relative z-10 flex w-full flex-col items-center text-center">
        <div className="mb-4 flex items-center gap-2 rounded-full border border-candle/30 bg-stone/80 px-3 py-1 text-xs font-medium tracking-wide text-candle uppercase">
          <HalloweenPumpkin className="size-5" />
          Kiroween crypt
        </div>
        <h1 className="type-display text-6xl text-bone sm:text-8xl">
          Codebase{" "}
          <span className="text-candle">Crypt</span>
        </h1>
        <p className="mt-5 mb-10 max-w-xl text-base text-ash sm:text-lg">
          Summon any GitHub repository and see which files haunt it: forgotten ghosts, cursed
          relics, and tombstones — lit only where the maintenance debt lives.
        </p>
        <SummonForm />
      </section>

      <section aria-labelledby="demo-heading" className="relative z-10 mt-16 w-full">
        <h2 id="demo-heading" className="type-display mb-5 text-3xl text-bone">
          Or visit a demo crypt
        </h2>
        <DemoCryptCards />
      </section>
    </main>
  );
}
