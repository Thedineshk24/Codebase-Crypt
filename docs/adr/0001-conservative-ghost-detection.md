---
status: accepted
---

# Conservative Ghost detection

A Ghost claims a file is dead code, and a developer who sees a heavily used file labeled dead stops trusting every other label in the Crypt. So Ghost detection prefers missing a dead file over flagging a live one: when the evidence is incomplete, the file is not a Ghost.

A file is a Ghost only when nothing else references it and nobody has changed it recently. "Nothing references it" is established one of two ways, chosen per language:

- **Import graph** for languages where one file names another: JS/TS, Python, Go (at package level), Rust (module tree), PHP (via `composer.json` PSR-4 mapping), Dart, Ruby `require_relative`, and C/C++ headers.
- **Name search** for languages where files are used without imports: Java, Kotlin, C#, Swift, Elixir, Scala, and Rails-style autoloaded Ruby. A file is unreferenced when none of its top-level declared names appears in any other scanned file.

Importers are searched across up to 400 source files, even though the Crypt shows at most 120. A file is never a Ghost if its language has no detector, it declares no recognizable names, an import could not be resolved, the repository was too large to scan fully, or it is an entrypoint, test, migration, script, or file named in a build or config file. When a language has no detector, the Crypt says so instead of staying silent.

## Considered Options

- **Recent inactivity alone** (the original rule): no commits in 90 days and in the oldest 30% of the repository. Rejected because stable, widely imported files are often the healthiest code in a repository, and this rule labeled them dead.
- **GitHub code search API**: rejected because its rate limit (about 10 requests per minute) cannot serve a single Summon.
- **Import parsing for JS/TS and Python only**: rejected because judges and users summon repositories in any language. Import statements alone would wrongly flag nearly every Java, C#, or Swift file.

## Consequences

Some real dead code goes unflagged, especially in languages that use name search and in very large repositories. This is the intended trade-off. A property-based test encodes the core guarantee for every supported language: a file that another file imports or references is never a Ghost.
