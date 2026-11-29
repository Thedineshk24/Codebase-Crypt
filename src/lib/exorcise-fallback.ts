export interface ExorciseMetrics {
  score: number
  type: string
  commits90d: number
  loc?: number
  todoCount?: number
}

export interface ExorciseSpec {
  requirements: string
  design: string
  tasks: string
}

/** Deterministic template used when the LLM is unavailable. */
export function buildFallbackSpec(path: string, metrics: ExorciseMetrics): ExorciseSpec {
  return {
    requirements: `# Refactor: ${path}\n\n## Problem\nThis file has a Haunting Score of ${metrics.score}/100 (${metrics.type}).\n\n## Requirements\n- [ ] WHEN the file is refactored THEN technical debt is reduced\n- [ ] WHEN tests are added THEN coverage improves`,
    design: `# Design: ${path}\n\n## Current State\n- Lines of code: ${metrics.loc ?? 'unknown'}\n- Commits (90d): ${metrics.commits90d}\n- TODO count: ${metrics.todoCount ?? 0}\n\n## Proposed Changes\n- Extract pure functions\n- Add unit tests\n- Remove dead code`,
    tasks: `# Tasks: ${path}\n\n- [ ] 1. Audit and document current behavior\n- [ ] 2. Write characterization tests\n- [ ] 3. Refactor in small safe steps\n- [ ] 4. Remove dead code\n- [ ] 5. Update documentation`,
  }
}
