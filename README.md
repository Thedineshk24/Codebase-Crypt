# Codebase Crypt

Summon a public GitHub repository and explore it as a **haunted crypt**. Every light is a real maintenance signal: Ghosts, Cursed Relics, and Tombstones. Exorcise any file into a ready-to-run Kiro spec bundle.

Halloween / Kiroween costume-contest UI: purple night, pumpkin candlelight, ectoplasm, and tombstone moss.

**Start here:** the story demo [`codebase-crypt/haunted-checkout`](/crypt/codebase-crypt/haunted-checkout?file=src%2Fcheckout.ts&filter=cursed-relic) (63 files, grade Haunted) — opens on the Cursed Relic `checkout.ts`. Deep links support `?file=` and `?filter=`.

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
