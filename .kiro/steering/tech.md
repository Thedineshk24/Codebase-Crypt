---
inclusion: always
---

# Tech rules

`AGENTS.md` holds the Next.js 16, Tailwind v4, @xyflow/react, AI SDK, and shadcn/ui notes. This file adds the rules that are not visible in config.

## Performance budget

| Path | Budget |
| --- | --- |
| Demo crypt load | under 500 ms |
| Live Summon of a 120-file repo | under 10 s |
| Exorcise | under 8 s |
| Landing LCP (throttled mid-range laptop) | under 2.5 s |
| Map pan with fog on | 60 fps, p95 frame under 16.7 ms |

- Animate `transform` and `opacity` only. Glows animate the opacity of a pseudo-element; box-shadow, filter, width, height, and top/left stay static.
- Heavy client-only code (the fog shader, audio) loads with a dynamic import after first paint.
- Measure a performance claim with a DevTools trace or recorded frame timings before stating it in an issue, PR, or README.

## GitHub and LLM calls

- File bodies come from `raw.githubusercontent.com`, which does not spend GitHub API quota. Fetch at a concurrency of 16.
- The Crypt shows at most 120 files; the reference scan reads up to 400 source files.
- Exorcise always has a working answer: on LLM failure, timeout, or rate limit, return the template spec bundle with a visible note.
- Secrets live in environment variables only. `.env.example` documents every variable.

## Testing

- `npm test` (Vitest + fast-check), `npm run lint`, and `npm run build` pass before an issue closes.
- The scoring and classification modules stay pure (no I/O) so property-based tests can drive them.
- Every rule that protects trust gets a property test. The core one: a file that another file imports or references is never a Ghost.
- Tests assert observable behaviour (scores, types, reasons, rendered output), so internal refactors keep them green.
