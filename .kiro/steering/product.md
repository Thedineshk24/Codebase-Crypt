---
inclusion: always
---

# Product: Codebase Crypt

Codebase Crypt shows a public GitHub repository as a haunted crypt. Each Haunting is a real maintenance problem, and Exorcise turns one into a ready-to-run Kiro spec bundle. Use the exact terms in `GLOSSARY.md` in code, UI copy, tests, commits, and issues.

## Audience

- **Developers who inherit code they didn't write**, and need to know within seconds what is dead, what is fragile, and what to fix first.
- **Hackathon judges** (Kiroween 2026, Costume Contest category) who spend about 3 minutes per project: one click into a demo crypt, an immediate first impression, and a clear Kiro story.

## Product rules

- **Spooky = Informative.** Every spooky element encodes a real number: light, glow, fog density, motion, sound pitch. A decorative effect with no metric behind it is cut.
- **Only Hauntings emit light.** Healthy files are unlit stone. Light on screen always means a problem.
- **Trust over coverage.** A wrong label costs more than a missing one. When evidence is incomplete, a file is not a Ghost (see `docs/adr/0001-conservative-ghost-detection.md`). When a capability is unavailable, the UI says so plainly.
- **Zero dead ends.** Every screen offers a next action: Landing → Summon or a demo crypt; Crypt → filter or inspect; Inspector → Exorcise; spec bundle → copy or download. Errors offer a demo crypt.
- **Readable at 1080p.** File paths, scores, and labels stay legible in a screen recording.

## Where decisions live

- Vocabulary: `GLOSSARY.md`
- Architecture decisions: `docs/adr/`
- Redesign scope and acceptance criteria: `.kiro/specs/crypt-redesign/` and GitHub issues #13–#31
- Visual and motion rules: `.kiro/steering/design-system.md` (loaded with component and style files)
