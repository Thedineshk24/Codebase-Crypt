# Codebase Crypt

Summon a public GitHub repository and explore it as a **haunted crypt**. Every light is a real maintenance signal: Ghosts, Cursed Relics, and Tombstones. Exorcise any file into a ready-to-run Kiro spec bundle.

Halloween / Kiroween costume-contest UI: purple night, pumpkin candlelight, ectoplasm, and tombstone moss.

**Live:** [codebase-crypt.vercel.app](https://codebase-crypt.vercel.app)

**Start here:** the story demo [`codebase-crypt/haunted-checkout`](https://codebase-crypt.vercel.app/crypt/codebase-crypt/haunted-checkout?file=src%2Fcheckout.ts&filter=cursed-relic) (63 files, grade Haunted) — opens on the Cursed Relic `checkout.ts`. Deep links support `?file=` and `?filter=`. That crypt also has a **Séance**: play or scrub a scripted 12-week arc. Live Summons with `GITHUB_TOKEN` replay real commit heat instead.

## A minute in the Crypt

1. Open the [story crypt](https://codebase-crypt.vercel.app/crypt/codebase-crypt/haunted-checkout?file=src%2Fcheckout.ts&filter=cursed-relic). The grade is Haunted. The lit file is `src/checkout.ts`. Scrub the Séance to watch the 12-week arc.
2. Read the inspector: churn, TODOs, and the Haunting Score are the reasons it is a Cursed Relic.
3. Choose **Exorcise with Kiro Spec**. The bundle is `requirements.md`, `design.md`, and `tasks.md`. Copy it, download the zip, or write it into a local clone and open `requirements.md` in Kiro.
4. Or Summon a real repository: `expressjs/express`. Demo crypts are fixtures, so they open without a GitHub call. A live Summon reads the public tree.

## How a file gets its label

A **Haunting Score** is 0–100 for one file: the worse of its churn and its age counts for 65, its size for 35, and TODO/FIXME comments add up to 20. Churn, age, and size are normalized across that Crypt, so the number is how the file compares with its neighbors.

| Label | When |
| --- | --- |
| Cursed Relic | High churn and a Haunting Score of at least 60. The file most likely to break next. |
| Ghost | Nothing else references it, it has no commits in 90 days, and it is among the oldest files. Likely dead code. |
| Tombstone | Score of at least 35, or at least three TODO/FIXME comments, and it is not a Cursed Relic or a Ghost. |
| Healthy | None of the above. |

A **Haunting Grade** describes the whole repository, never one file, from the share of files that are Hauntings: Sanctified, Restless, Haunted, then Cursed.

A Ghost is a strong claim, so a file is not one when the evidence is thin. Entrypoints, tests, migrations, scripts, config, and files named in a build file are never Ghosts. The same is true when the scan could not read every source file, or when an import could not be resolved. Detectors cover:

- **Import graph:** JavaScript/TypeScript, Python, Go (a whole package at a time; `package main` is never a Ghost), Rust (`mod` from `lib.rs`, `main.rs`, or `bin/`), PHP (`use` / `require` / `include` through composer.json PSR-4), Dart (`import` / `export` / `part`, including `package:<name>/`), Ruby (`require_relative` and `require` under `lib/`), C/C++ headers (`#include`). `.c` and `.cpp` files are never Ghosts.
- **Name search:** Java, Kotlin, C#, Swift, Scala, Elixir, and Rails `app/` code. A file is unreferenced only when none of its top-level names appears in another scanned file. A file that declares nothing recognizable is never a Ghost. Rails controllers, jobs, mailers, and channels are never Ghosts.

If the repository's language has no detector, the Crypt says so and marks no Ghosts.

## How Kiro is used

The product rules, palette, and motion limits live in [`.kiro/steering/`](./.kiro/steering). Feature specs live in [`.kiro/specs/`](./.kiro/specs). Exorcise is the part a visitor runs: it turns one Haunting into a spec bundle, then `kiro://file/…` opens `requirements.md` in Kiro IDE on macOS, Windows, or Linux once that file is on disk.

## Getting Started

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Demo crypts load instantly with no GitHub token.

Optional env (see `.env.example`):

- `GITHUB_TOKEN` — raises GitHub API rate limits for live Summons
- `GOOGLE_GENERATIVE_AI_API_KEY` — powers Exorcise via Gemini (falls back to a template otherwise)

After Exorcise, **Write spec to folder** saves `.kiro/specs/exorcise-…` into a local clone (Chromium on macOS, Windows, or Linux). Paste that folder’s full path — `/Users/…`, `/home/…`, `C:\…`, or a UNC share — and **Open requirements.md in Kiro** uses `kiro://file/…`. Kiro IDE has to be installed; the link cannot carry the spec text itself.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Local Next.js server |
| `npm test` | Vitest suite |
| `npm run lint` | ESLint |
| `npm run build` | Production build |
| `node scripts/contrast.mjs` | WCAG AA check for theme tokens |

## Vocabulary

See [`GLOSSARY.md`](./GLOSSARY.md) for Crypt, Haunting, Ghost, Cursed Relic, Tombstone, Summon, and Exorcise.
