import { DemoCryptCards } from "@/components/DemoCryptCards";
import { SummonForm } from "@/components/summon-form";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center px-4 py-12 sm:py-20">
      <section className="flex w-full flex-col items-center text-center">
        <h1 className="type-display text-6xl text-bone sm:text-8xl">
          Codebase Crypt
        </h1>
        <p className="mt-5 mb-10 max-w-xl text-base text-ash sm:text-lg">
          Summon any GitHub repository and see which files haunt it: forgotten ghosts, cursed
          relics, and tombstones.
        </p>
        <SummonForm />
      </section>

      <section aria-labelledby="demo-heading" className="mt-16 w-full">
        <h2 id="demo-heading" className="type-display mb-5 text-3xl text-bone">
          Or visit a demo crypt
        </h2>
        <DemoCryptCards />
      </section>
    </main>
  );
}
