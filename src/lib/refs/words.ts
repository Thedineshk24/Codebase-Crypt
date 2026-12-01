/** Shared matchers for detectors. Comments come out; string contents stay for mention checks. */

export function stripComments(body: string, hashComments = false): string {
  let out = body.replace(/\/\*[\s\S]*?\*\//g, ' ')
  out = out.replace(/\/\/[^\n]*/g, ' ')
  if (hashComments) out = out.replace(/(^|\s)#[^\n]*/g, '$1 ')
  return out
}

/** Code with comments and string/char literals blanked, for declaration scanning. */
export function stripCode(body: string, hashComments = false): string {
  return stripComments(body, hashComments)
    .replace(/"(?:\\.|[^"\\\n])*"/g, '""')
    .replace(/'(?:\\.|[^'\\\n])*'/g, "''")
    .replace(/`(?:\\.|[^`\\])*`/g, '``')
}

/** Text that sits outside `{...}`, so nested types are not treated as top-level. */
export function topLevel(body: string): string {
  let depth = 0
  let out = ''
  for (const ch of body) {
    if (ch === '{') {
      depth++
      if (depth === 1) out += ' '
      continue
    }
    if (ch === '}') {
      depth = Math.max(0, depth - 1)
      continue
    }
    if (depth === 0) out += ch
  }
  return out
}

const KEYWORDS = new Set([
  'if', 'for', 'while', 'when', 'interface', 'class', 'do', 'else', 'try', 'catch',
  'switch', 'return', 'fun', 'func', 'def', 'type', 'object', 'struct', 'enum',
])

export function declaredNames(region: string, pattern: RegExp): string[] {
  const names = new Set<string>()
  pattern.lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = pattern.exec(region)) !== null) {
    const name = m[1]
    if (name && !KEYWORDS.has(name)) names.add(name)
  }
  return [...names]
}

export function mentionsName(body: string, name: string): boolean {
  if (name.length < 3) return false
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?<![\\w$])${escaped}(?![\\w$])`).test(body)
}
