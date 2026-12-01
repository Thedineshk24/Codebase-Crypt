/**
 * Shared types for the reference scan (ADR 0001).
 *
 * A detector reads one source file and reports which repo files it references.
 * Import-graph detectors (JS/TS, Python, Go, Rust, PHP, Dart, Ruby, C/C++)
 * resolve specifiers to repo paths. Name-search detectors implement `declares`
 * so the scan can build `RepoContext.declarations`, then resolve used names to the
 * declaring paths in `detect`.
 */

/** A `paths` alias from a tsconfig/jsconfig, with targets already made repo-relative. */
export interface PathAlias {
  /** Pattern with at most one `*`, e.g. `@/*` */
  pattern: string
  /** Repo-relative targets with the same `*`, e.g. `src/*` */
  targets: string[]
}

/** One tsconfig.json / jsconfig.json, flattened through relative `extends`. */
export interface AliasConfig {
  /** Directory the config lives in ('' for repo root) */
  dir: string
  /** Repo-relative baseUrl directory, or null when unset */
  baseUrl: string | null
  paths: PathAlias[]
}

/** One package.json in the repository. */
export interface WorkspacePackage {
  /** Directory the package.json lives in ('' for repo root) */
  dir: string
  name: string | null
  /** `main` field, relative to `dir` */
  main: string | null
  /** Repo paths named by main/module/bin/exports/browser/types/scripts */
  entries: string[]
  /** `imports` field (`#internal` specifiers), targets relative to `dir` */
  imports: PathAlias[]
}

export interface RepoContext {
  /** Every blob path in the repository */
  paths: ReadonlySet<string>
  /** Every directory that contains at least one blob ('' is the root) */
  dirs: ReadonlySet<string>
  /** Lower-cased filename stem → repo paths (for "could this unresolved import match?") */
  stems: ReadonlyMap<string, readonly string[]>
  /** Bodies of fetched build/config files (package.json, tsconfig, pyproject, Dockerfile…) */
  configBodies: ReadonlyMap<string, string>
  aliasConfigs: readonly AliasConfig[]
  packages: readonly WorkspacePackage[]
  /** Python import roots as directory prefixes: '' (repo root), 'src/', … */
  pythonRoots: readonly string[]
  /** Declared top-level name → declaring paths (filled by name-search detectors, #18) */
  declarations: ReadonlyMap<string, readonly string[]>
}

/** An import that could not be resolved, with the repo files it might point to. */
export interface UnresolvedRef {
  specifier: string
  /** Repo paths this import could target. Each one is excluded from Ghost detection. */
  candidates: string[]
}

export interface DetectorResult {
  /** Repo paths this file imports or references */
  refs: string[]
  unresolved: UnresolvedRef[]
}

export interface ReferenceDetector {
  id: string
  /** Display name, e.g. "JavaScript/TypeScript" */
  language: string
  /** True when this detector reads `path` for outbound references */
  scans(path: string): boolean
  /**
   * True when this detector sees every way `path` can be referenced, so a file with no
   * inbound references may be a Ghost. Files no detector covers are never Ghosts.
   */
  covers(path: string): boolean
  /**
   * When set, a fetched body can refuse Ghost eligibility even though `covers` is true
   * (Go `package main`, or a name-search file that declares no recognizable names).
   * A missing body is treated as not eligible.
   */
  ghostCandidate?(path: string, body: string): boolean
  /** Optional first pass for name-search detectors: top-level names declared in `path`. */
  declares?(path: string, body: string): string[]
  detect(path: string, body: string, ctx: RepoContext): DetectorResult
}
