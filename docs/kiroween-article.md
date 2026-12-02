# Summoned in a Few Hours: How Codebase Crypt Got Built for Kiroween 2026

*Written as part of the Kiroween 2026 hackathon.*

Kiroween asks for something wicked, built with Kiro, during the submission window, and judged on whether a real person would use it, whether Kiro was used with intent, whether the design holds together, and whether the idea is actually new. Codebase Crypt is our answer: paste a public GitHub URL, and the repository opens as a haunted crypt. Every light on the map is a maintenance signal. Click a file and you can Exorcise it into a Kiro spec bundle — `requirements.md`, `design.md`, and `tasks.md` — ready to drop into `.kiro/specs/` or open in Kiro IDE.

The live app is [codebase-crypt.vercel.app](https://codebase-crypt.vercel.app). The story demo, a 63-file checkout that grades Haunted and opens on the Cursed Relic `src/checkout.ts`, is [here](https://codebase-crypt.vercel.app/crypt/codebase-crypt/haunted-checkout?file=src%2Fcheckout.ts&filter=cursed-relic).

This is the account of what that build actually contained, timed from the commit log. The product a judge can walk — Summon, map, inspect, Exorcise — was standing after about two hours of commits, split across one Saturday evening and one Sunday morning in late November 2026. The afternoon of that Sunday, and the nights through 2 December, are what made the crypt refuse to lie.

Built by [Dinesh Katariya](https://x.com/thedineshk24).

## The problem hiding in plain sight

A growing repository does not announce its decay. Orphaned files sit next to the ones everyone edits. A module that breaks every sprint looks, in the file tree, identical to a module nobody has touched since spring. TODO comments accumulate in files that still compile. The tools that know about this — churn reports, dead-code linters, TODO greps — speak in terminal logs. Developers learn to scroll past them. And even when someone does stop on a warning, the next step is still manual: read the file, decide what “fix” means, and write the plan.

Codebase Crypt closes that gap in one costume. The metaphor is Halloween because the hackathon is Halloween, and because a crypt is a good model of a repository you inherited: chambers (directories), relics (the files that will not stay buried), ghosts (code nothing references), tombstones (debt that is real and not yet fatal). The costume is the interface. The product is the translation from a visual into a spec another agent can execute.

The product rule we wrote down before the palette settled is the one that kept the costume from becoming decoration: **spooky means informative**. Light, glow, and motion encode a number. A decorative effect with no metric behind it gets cut. Healthy files are unlit stone. If something on the map is glowing, it is a problem.

## Specs before a single screen

The first commit, on Saturday 22 November 2026 at 4:04 pm IST, did not create a Next.js app. It created `.kiro/`: a requirements document, a design document, a task list, steering files, a save hook, and a library of skills. Six hundred files landed in that commit, most of them skills — the working agreements an agent reads before it writes. The application code started eighteen minutes later.

That order is the whole argument for spec-driven development, and it is the part of this project that would not have happened the same way by vibe coding.

The requirements file states the problem in one paragraph, then twenty-two user stories written as a judge would experience them. A first-time visitor gets three demo crypts with no sign-up, and a demo opens in under 500 milliseconds. A developer pastes a public GitHub URL. The map renders in under 10 seconds for a repository of up to 120 source files, and says so when it was truncated. Files group into chambers by directory. Filter pills, search, and a Haunting Grade sit in a HUD. A click opens an inspector with the score, the reasons in plain English, and a GitHub link. Exorcise returns three Markdown files in under 8 seconds, copyable or downloadable as a zip. Errors never dead-end: a private repo, a typo, or a rate limit still offers a demo crypt. Body text meets WCAG AA, because a hackathon demo that fails in a 1080p recording has failed.

The same document locks the engineering decisions so they are not relitigated mid-build. One Git Trees call plus a few batched GraphQL history requests, not one request per file. File bodies fetched lazily from `raw.githubusercontent.com`, which does not spend API quota. A pure scoring module with zero I/O, so property tests can run without network mocks. Gemini 2.5 Flash through the Vercel AI SDK, with a deterministic Markdown template if the model fails or the clock runs out. Three pre-baked fixtures — Express, FastAPI, and React — generated from a real analyzer run, so judging day does not depend on GitHub being kind. A 15-minute CDN cache. No accounts, no database, no private-repo OAuth. Those last items are written under “Out of Scope” on purpose. A few-hour build survives by refusing work.

The task list turns that spec into ordered, checkable units. Task 1 is the scaffold and the scoring engine. Task 2 is the analyze route. Task 3 is fixtures. Tasks 4 through 10 are the screens. Task 11 is the verification pass. By Sunday morning, 71 of 74 boxes were checked. The three left open were the ones that need a live key, a cold visitor, and a production URL — the kind of check you do with the app in front of you, not inside a unit test.

Vibe coding would have produced a gothic page and a prompt. The spec produced a contract: budgets, formulas, failure behavior, and a definition of done that an agent could execute without asking what “haunted” meant.

## Hour one: the engine, before the costume

From 4:22 pm to 4:53 pm that Saturday, the stack came up and the brain of the product was written.

Next.js 16 on the App Router, React 19, TypeScript, Tailwind v4 (theme tokens in `globals.css`, no `tailwind.config`), Vitest, fast-check, `@xyflow/react` for the map, the AI SDK with Google’s Gemini provider, Zod, and JSZip. `AGENTS.md` records the breaking changes so the next session does not invent the old APIs: route `params` are a Promise, GET handlers are dynamic unless you export `revalidate`, the cache header is set on the Response itself.

Then the scoring engine, as pure functions.

A Haunting Score is 0–100 for one file, computed against its neighbors in that crypt:

```
score = round(min(100,
  max(churnNorm, ageNorm) × 65
  + sizeNorm × 35
  + min(todoCount × 4, 20)
))
```

Churn, age, and size are min-max normalized across the repository. If every file is the same size, size contributes nothing — a zero-variance input normalizes to zero, which we fixed the morning the fixtures landed, because a crypt where every file scored as if it were the largest file is a crypt that cannot be trusted. The `max` of churn and age is deliberate. A file is risky because it changes constantly, or because it has been left alone so long that nobody remembers it. Those are different diseases. Adding them would double-count a file that is both old and busy, and would under-count a file that is only one of those things. The worse of the two owns 65 points. Size owns 35, because a large file is harder to change safely even when it is calm. TODOs add up to 20, four points each, and they arrive late: the first Summon does not download every file body. The score updates when you open the inspector and the raw file comes back.

Classification is a set of dominant-trait rules, applied in order:

| Label | Rule |
| --- | --- |
| Cursed Relic | Churn in the top of the repo (`churnNorm ≥ 0.6`) and a score of at least 60. The file most likely to break next. |
| Ghost | Nothing else references it, the reference scan says it is eligible, no commits in 90 days, and it sits in the oldest 30% (`ageNorm ≥ 0.7`). |
| Tombstone | Score of at least 35, or at least three TODO/FIXME comments, and it is neither of the above. |
| Healthy | Everything else. Unlit. |

The Haunting Grade describes the repository, never a file. Sanctified under 10% Hauntings, Restless above 10%, Haunted above 30%, Cursed above 60%. An empty crypt is Sanctified. Grades and files use different words on purpose, and `GLOSSARY.md` forbids the swaps — a Ghost is not an “orphan,” a Summon is not a “scan,” an Exorcise is not a “fix.” Steering tells the agent to use those words in code, UI copy, tests, commits, and issues. That sounds fussy until you watch an agent invent three names for the same concept in one afternoon.

The property tests went in the same commit as the formula. fast-check checks what example tests cannot:

- The score is always inside 0–100.
- Maximum inputs (`churnNorm = 1`, `ageNorm = 1`, `sizeNorm = 1`, five TODOs) always produce 100.
- Raising churn, age, size, or TODO count never lowers the score.
- Every file receives exactly one label.
- A path that looks like an entrypoint, a test, or a config file is never a Ghost.

A Kiro hook, `.kiro/hooks/on-save-scoring.json`, runs that suite on every save of `scoring.ts` or its test. The feedback loop is the file save. You do not remember to run the tests. The hook remembers.

By 4:47 pm the two routes existed. `GET /api/analyze` pulls the tree, batches commit history (GraphQL aliases when `GITHUB_TOKEN` is set, a thinner REST fallback when it is not), scores every node, and returns JSON with `Cache-Control: public, s-maxage=900, stale-while-revalidate=300` and `export const revalidate = 900`. `POST /api/exorcise` asks Gemini for the three spec sections. The hour ended at 4:53 pm. There was no page yet. There was an engine you could test without a browser.

## Sunday morning: the crypt you can walk

A week later, 29 November, from 10:26 am to 11:31 am IST, the interface arrived as a sequence of commits that match the task list almost line for line. Sixty-five minutes.

Fixtures first, including a real analyzer run of Express, FastAPI, and React, plus the zero-variance normalization fix. Then the landing page: a URL field that enables Summon only for a valid GitHub URL, and demo cards that navigate to `/crypt/[owner]/[repo]` with no network call. A contrast bug on the Sanctified badge was fixed nine minutes after the page existed — the token was lifted until it cleared 4.5:1, and `scripts/contrast.mjs` remains the check.

The map is React Flow. Files are nodes. Directories are Chamber parent nodes. A tested grid layout places each directory’s files inside a sized chamber, then tiles the chambers across the canvas. Node width and height are explicit, because React Flow will not measure a node that has not told it how big it is; we learned that the next day, in a one-file fix, when chambers collapsed. The HUD carries filter pills (All, Ghosts, Cursed Relics, Tombstones), filename search that dims non-matches, entity counts, the grade, and a truncation badge when the crypt stopped at 120 files. The inspector is a shadcn Sheet: score, reasons, lines of code, commits, age, TODOs, inbound references, a GitHub link. Exorcise is a shadcn Artifact with tabs, copy, and a zip of the three Markdown files. The loader is themed progress, not a spinner. The error card offers the three demos so a 404 is still a way in. The explorer page wires all of it, and a small Suspense fix lets the route params resolve without blocking the navigation.

At 11:06 am a verification pass: lint, contrast, the license file the hackathon requires at the top of a public repo. At 11:09 am the task metadata read 71 of 74. At 11:31 am navigation into a crypt was instant.

That is the costume-contest demo, standing. Landing, Summon, map, inspect, Exorcise, download. The path a judge has three minutes to walk.

## The afternoon we stopped calling old files dead

The first Ghost rule was inactivity. No commits in 90 days, and old relative to the rest of the repo, with a regex to spare `index`, `page`, `layout`, `main`, and tests. It is the rule you write when you have an hour. It is also wrong. The most stable, widely imported file in a repository is often the healthiest code in it. Label that file a Ghost and the visitor stops believing the Cursed Relics too. Trust is the product. A wrong label costs more than a missing one.

At 1:03 pm the same Sunday we wrote that down as an architecture decision, ADR 0001, and rewrote detection to match it.

A file is a Ghost only when three independent facts agree: nothing else references it, nobody has changed it in 90 days, and it is among the oldest files. “Nothing references it” is established per language, and the scan reads up to 400 source files even though the map shows 120 — a Ghost hiding behind a file we chose not to draw is still a Ghost we should not claim.

Import graphs, where one file names another:

- JavaScript and TypeScript
- Python
- Go, a whole package at a time, and `package main` is never a Ghost
- Rust, following `mod` from `lib.rs`, `main.rs`, or `bin/`
- PHP, through `use` / `require` / `include` and the PSR-4 map in `composer.json`
- Dart, including `package:<name>/` imports
- Ruby `require_relative` and `require` under `lib/`
- C and C++ headers. `.c` and `.cpp` files themselves are never Ghosts, because a header including them is the wrong direction to trust

Name search, where code is used without importing the file: Java, Kotlin, C#, Swift, Scala, Elixir, and Rails `app/`. A file is unreferenced only when none of its top-level names appears, on a word boundary, in any other scanned file. A file that declares nothing recognizable is never a Ghost. Rails controllers, jobs, mailers, and channels are loaded by convention and are never Ghosts.

The same conservatism covers the cases the scan cannot see. Entrypoints, tests, migrations, scripts, examples, dotfiles, and framework files loaded by directory convention are excluded by path. If an import cannot be resolved, the file it might have meant is not a Ghost. If the repository was too large, or a fetch failed, no file is a Ghost, and the HUD says the detection was limited. If the language has no detector, the crypt says that too, instead of silently marking nothing and hoping you notice.

A property test encodes the guarantee across every supported language: a file that another file imports or references is never a Ghost.

We rejected two alternatives in the ADR. Inactivity alone, for the reason above. GitHub code search, because its rate limit is about ten requests a minute and cannot serve a single Summon. Some real dead code goes unflagged. That is the intended trade.

The same afternoon, Exorcise grew a conscience of its own. Ten AI Exorcises per visitor per hour, counted in Vercel Runtime Cache. A content-hash cache so the same file does not call the model twice, and a cache hit does not spend the quota. An 8-second budget for the whole request, including the file fetch, with the model aborted when the remainder runs out and a floor so a slow fetch does not leave the model a few hundred milliseconds. On a missing API key, a rate limit, a timeout, or a model error, the route still returns 200 with a template spec and a visible note explaining why. The visitor always leaves with a bundle.

The design system landed beside it, as steering that loads only when the agent is editing components or `globals.css`. Purple-black night (`#0B0712`), stone, raised panels, parchment text, pumpkin candle for actions, ember for Cursed Relics, ectoplasm green for Ghosts, moss for Tombstones. Cormorant Garamond for display, Geist for UI, JetBrains Mono for paths. Motion is budgeted: 120–160 ms on press, 240 ms to open the inspector, a short ritual while Exorcise thinks, and `prefers-reduced-motion` replacing movement with crossfades. Hover effects exist only on fine pointers. Glows animate opacity, not box-shadow. The inspector is solid stone, not a backdrop blur, because a blurred panel over moving fog repaints every frame.

The steering doc describes a WebGL fog shader. What shipped on the landing page is a static CSS fog layer. Infinite fog, bat, and flicker loops were removed on purpose — they read as generated atmosphere and they janked the scroll. The rule outranked the effect. That is the design system doing its job.

## What a Summon actually does

A live Summon is a small number of GitHub calls, by design.

The tree comes from the Git Trees API. Paths under `node_modules`, `vendor`, `dist`, `.next`, and the usual binary extensions are dropped. At most 120 source files are scored and drawn. Commit history, when a token is present, is fetched with GraphQL field aliases in chunks of a few dozen files: `history(first: 20, path: "...")` on `HEAD`, which yields a 90-day commit count, days since the last edit, and the timestamps the Séance later rewinds. Without a token, the route falls back and says so; it does not invent per-file heat. File bodies wait until you click. They come from raw GitHub, sixteen at a time when a scan needs them, and they do not spend REST quota.

Demo crypts never take that path. `fixtures.ts` serves committed JSON. Express, FastAPI, and React open with zero external calls, which is why a judge on conference wifi still sees a crypt. The fourth fixture, `codebase-crypt/haunted-checkout`, is synthetic and labeled as such. Its GitHub file links are withheld, because there is no such repository to open. It exists so the story of decay can be shown on demand: `src/checkout.ts` at 420 lines, 28 commits in 90 days, 14 TODOs, a score of 92, six inbound references. A Cursed Relic. Beside it, `legacy/legacy_sync.js`, untouched for 410 days, referenced by nothing. A Ghost.

Deep links carry the moment. `?file=` selects a node. `?filter=` sets the HUD. You can send a colleague the exact relic you mean.

Shareable URLs are `/crypt/[owner]/[repo]`. The analyze route’s 15-minute cache means the second visitor does not pay for the first visitor’s Summon.

## Exorcise, and the handoff into Kiro

Exorcise is the feature that makes this a Kiro project rather than a Halloween dashboard.

The prompt is short and specific. The model sees the path, the score, the type, the commit count, the line count, the TODO count, and the first 4,000 characters of the file. It must return three strings, validated by Zod: requirements in WHEN/THEN acceptance criteria, a design with the current state and the proposed change, and a task checklist. At most 180 words a section. Gemini 2.5 Flash, `generateObject`, 1,600 output tokens.

The bundle can leave the browser three ways. Copy a tab. Download a zip laid out as `.kiro/specs/exorcise-<slug>/`. Or, on Chromium, write the folder into a local clone the visitor points at. Paste the absolute path of that clone — macOS, Windows, Linux, or a UNC share — and **Open requirements.md in Kiro** builds a `kiro://file/…` URL. Kiro IDE registers that scheme on all three desktops and opens the file that is already on disk. The link cannot carry the spec text itself; the write step is what makes the handoff real. The path is remembered in the browser for the next Exorcise.

The template fallback is not an embarrassment path. It is part of the contract. A demo with no API key, a visitor who has used the hour’s ten calls, a model that times out: each one still produces requirements, design, and tasks derived from the metrics, with a sentence that says where the text came from. Judges can finish the story. Users are not shown a spinner that dies.

## The Séance

On 2 December, early morning IST, the crypt learned to move through time.

A Séance replays eight samples across twelve weeks: 12, 10, 8, 6, 4, and 2 weeks ago, then one week ago, then today. On a live Summon it is commit heat. For each sample we rewind the timestamps we already fetched, recompute churn and age, and rescore. Size, TODOs, and imports stay as of today — we did not download historical blobs — and the note on the bar says exactly that. The last frame is copied from the Summon, so “Today” matches the map you were just looking at, bit for bit.

On the haunted-checkout fixture the Séance is a story, and it is labeled as a story so nobody mistakes it for git history. Twelve weeks ago `checkout.ts` scores 18 and sits healthy. It climbs 28, 40, 55, then crosses into Cursed Relic at 68 and finishes at 92. Tombstones light up across the weeks until the grade is the grade you see now. Press play, or scrub. The bar names the Haunting that worsened most, and offers to show it.

When a Séance cannot play — no files, no history — the bar says why, in one sentence. Silence is not a state we ship.

## The costume, and the phone

The visual language is a candlelit crypt with the restraint of a serious tool. Chambers are stone vaults with tracked uppercase labels. Each file card has one cue: an arched top for a Tombstone, a translucent edge for a Ghost, an ember crack for a Cursed Relic, plain stone for a healthy file. Node size follows lines of code, clamped so a generated file cannot swallow the chamber. Glow follows the score. Motion is reserved for the highest-scoring Hauntings; the rest of the map is still. Type stays distinguishable without color.

Later commits lengthened the landing page, fixed GitHub links and deep-link origins, added Open Graph images, a sitemap, and robots rules, and made the crypt readable on a phone: safe-area padding, a footer that does not collide with the home indicator, an inspector that works when the map cannot sit beside it. A 1080p recording was the original constraint. A judge on a phone was the one we found by using it.

## How Kiro was used

This is the part the hackathon asks for in writing, so here it is without the tour-guide voice.

**Spec-driven development.** `.kiro/specs/codebase-crypt/` holds requirements, design, and tasks. The redesign has its own spec. Tasks are ordered, dependency-tagged, and checked. The comparison with vibe coding is concrete in this repo: the first hour produced formulas, budgets, failure behavior, and property tests; the second hour produced screens that already had acceptance criteria. We did not discover the 8-second Exorcise budget while watching a spinner. It was a requirement before the route existed.

**Steering.** Three files, with inclusion rules. `product.md` and `tech.md` are always on: audience, the spooky-means-informative rule, performance budgets, the GitHub and LLM call policy, the testing bar. `design-system.md` loads only for component and style files, so a change to the scoring engine is not drowned in palette notes. The strategy that mattered most was putting decisions where the agent would read them at the moment of editing, and putting vocabulary in a glossary the steering file points at. Agents drift toward synonyms. The glossary is how we stopped that.

**Hooks.** The scoring save hook runs the Vitest suite, unit and property tests, whenever `src/lib/scoring.ts` or its test changes. A second hook, the Ralph stop hook, was ported to Kiro’s v1 hook format and then disabled. Porting it was worth doing; leaving a stop hook enabled when we did not want an agent looping overnight was also worth doing. Hooks are tools, not trophies.

**Property-based testing.** fast-check covers the scoring invariants and the Ghost guarantee. The requirements we enabled it for are the ones that protect trust: bounded scores, monotonic scores, exhaustive classification, entrypoint immunity, and “an imported file is never a Ghost.” Example tests still pin the interesting corners — all-zero input is 0, the max input is 100, a single inbound reference clears a Ghost. Together that suite is 172 test cases across 18 files, from scoring and the reference graph to the Kiro URL builder, the zip layout, the Exorcise rate limiter, and the Séance rewind.

**The product emits Kiro specs.** Exorcise writes the same three files Kiro’s spec-driven flow expects, in the directory layout Kiro expects. The deepest use of Kiro in this project is that the output of the app is input for Kiro. A visitor who has never written a spec can still hand an agent a real one, grounded in the file’s score, its churn, and its source.

**Kiro IDE, via the URL scheme.** Once the spec is on disk, `kiro://file/…` opens `requirements.md` in the IDE on macOS, Windows, or Linux. We tested the path normalizer against drive letters, UNC shares, `file://` URLs, and quoted paths, because a handoff that fails on Windows is a handoff that fails for a large share of the people who would use it.

**Skills.** The repo carries a large `.kiro/skills/` library — design, review, TDD, domain modeling, animation review, and the working principles (fix root causes, test behavior, guard the context window, sequence verifiable units). They are the priors. The spec is the task. Steering is the constraint. The hook is the check. That stack is what “a few hours” was leaning on. The hours were short because the agent was not inventing the process at the same time as the product.

We did not use Kiro Crew, and we did not pretend to. One IDE-shaped workflow, used hard, beat a diagram of every feature on the hackathon page.

## What we left on the floor

Private repositories, accounts, saved crypts, a database, automatic pull requests, ambient audio, team leaderboards, and a full compiler for every language. Each of those would have made the demo longer and the product less finished. The out-of-scope list in the requirements file is dated the first hour and was still true on 2 December.

The map caps at 120 files. The reference scan caps at 400. Both limits are visible in the UI when they bind. A crypt that silently drops half the repository is worse than a crypt that says it stopped.

## The clock, honestly

| When | What landed | About |
| --- | --- | --- |
| Sat 22 Nov, 4:04–4:53 pm IST | Specs, steering, skills, hooks, Next.js scaffold, scoring engine, property tests, analyze route, Exorcise route | 50 minutes |
| Sun 29 Nov, 10:26–11:31 am IST | Fixtures, landing, map, HUD, inspector, Exorcise modal, loader, errors, license, contrast | 65 minutes |
| Sun 29 Nov, 1:03–1:46 pm IST | Glossary, ADR 0001, JS/TS and Python Ghosts, Exorcise rate limit and cache, design-system steering | 45 minutes |
| Sun 30 Nov | Halloween palette, a longer landing, explicit React Flow node sizes | an afternoon |
| Mon 1 Dec | SEO, the haunted-checkout story crypt, deep links, link and motion fixes | a day |
| Tue 2 Dec, through 3:41 am IST | Open in Kiro IDE, phone layout, Ghosts in nine more language families, the Séance, the footer credit | a night |

The first two rows are the hackathon myth, and they are real: a spec’d, tested, deployable costume you can click through, in under two hours of commits. The rows after are why the labels are safe to believe, why a phone can read them, and why Exorcise ends in Kiro rather than in a textarea. About 9,000 lines of application TypeScript sit under `src/` now, across 93 files. The `.kiro/` directory is tracked, which the rules require, and it is also the reason the later hours stayed coherent. Every session started from the same glossary, the same budgets, and the same decision about Ghosts.

## Walk it in three minutes

1. Open the [story crypt](https://codebase-crypt.vercel.app/crypt/codebase-crypt/haunted-checkout?file=src%2Fcheckout.ts&filter=cursed-relic). The grade is Haunted. The lit file is `src/checkout.ts`. Scrub the Séance and watch the score climb from a healthy 18 to a Cursed 92.
2. Read the inspector. Churn, TODOs, and the score are the reasons. They are numbers, with sentences attached.
3. Choose **Exorcise with Kiro Spec**. Read the three tabs. Copy them, download the zip, or write them into a clone and open `requirements.md` in Kiro.
4. Summon something real. `expressjs/express` is a demo fixture and opens instantly. A live public repository goes through the analyze route and, with a token, replays real commit heat in the Séance.

If the repository is private, mistyped, or rate-limited, the crypt does not shrug. It offers you another one.

That is the whole product. A repository, seen as a place. A light that means something. A spec at the end of the click. Built for Kiroween 2026, with Kiro, in a handful of hours that were short because the spec was written first.
