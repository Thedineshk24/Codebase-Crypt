/**
 * Path rules for files that are never Ghosts (ADR 0001): entrypoints, tests, migrations,
 * scripts and examples, config files, and framework files loaded by convention.
 * Pure: a path in, a reason or null out.
 */

/** Same regex the scorer has always used for entrypoint immunity. */
export const ENTRYPOINT_REGEX = /(?:^|\/)(?:index|page|layout|main|app)\.|\.(config|test|spec)\./

const TEST_RE = new RegExp(
  [
    String.raw`(?:^|/)(?:tests?|__tests__|specs?|testing|e2e|__mocks__|__fixtures__|fixtures|cypress|playwright)(?:[-_][^/]*)?/`,
    String.raw`\.(?:test|spec|stories|story|bench)\.[^/]+$`,
    String.raw`(?:^|/)test_[^/]*\.py$`,
    String.raw`_test\.py$`,
    String.raw`_test\.go$`,
    String.raw`(?:^|/)conftest\.py$`,
  ].join('|'),
)

const MIGRATION_RE = /(?:^|\/)(?:migrations?|alembic|db\/migrate)\//

/** Scripts, CLIs, examples, docs snippets and benchmarks are run directly, never imported. */
const SCRIPT_RE = /(?:^|\/)(?:scripts?|bin|examples?|samples?|demos?|docs?|docs_src|benchmarks?|bench|tools)\//

const CONFIG_RE = new RegExp(
  [
    String.raw`(?:^|/)\.[^/]+$`, // dotfiles: .eslintrc.js, .prettierrc.cjs
    String.raw`\.config\.[^/]+$`,
    String.raw`(?:^|/)[^/]*rc\.[cm]?[jt]s$`,
    String.raw`(?:^|/)(?:webpack|rollup|vite|vitest|jest|babel|karma|gulpfile|gruntfile|eslint|prettier|postcss|tailwind|commitlint|lint-staged|metro|svelte|astro|nuxt|next|remix|playwright|cypress|stylelint|esbuild|tsup|electron-builder)[^/]*\.[cm]?[jt]s$`,
    String.raw`(?:^|/)(?:setup|manage|noxfile|fabfile|tasks|wsgi|asgi|__main__|settings|gunicorn\.conf|celery)\.py$`,
    String.raw`(?:^|/)settings/[^/]+\.py$`,
    String.raw`\.d\.[cm]?ts$`,
    String.raw`\.pyi$`,
  ].join('|'),
  'i',
)

/**
 * Framework files loaded by file-system convention rather than imports:
 * Next.js app/pages router files, Nuxt auto-import dirs, Django autodiscovery.
 */
const CONVENTION_RE = new RegExp(
  [
    String.raw`(?:^|/)(?:route|loading|error|not-found|global-error|template|default|middleware|proxy|instrumentation|opengraph-image|twitter-image|icon|apple-icon|sitemap|robots|manifest)\.[cm]?[jt]sx?$`,
    String.raw`(?:^|/)pages/`,
    String.raw`(?:^|/)(?:composables|plugins|middleware|server/api|server/routes)/`,
    String.raw`(?:^|/)(?:models|admin|apps|urls|signals|receivers|handlers)\.py$`,
    String.raw`(?:^|/)(?:management/commands|templatetags)/`,
  ].join('|'),
)

export type ExclusionReason = 'entrypoint' | 'test' | 'migration' | 'script' | 'config' | 'convention'

/** Why `path` can never be a Ghost, or null when path rules alone don't exclude it. */
export function ghostExclusion(path: string): ExclusionReason | null {
  if (ENTRYPOINT_REGEX.test(path)) return 'entrypoint'
  if (TEST_RE.test(path)) return 'test'
  if (MIGRATION_RE.test(path)) return 'migration'
  if (SCRIPT_RE.test(path)) return 'script'
  if (CONFIG_RE.test(path)) return 'config'
  if (CONVENTION_RE.test(path)) return 'convention'
  return null
}
