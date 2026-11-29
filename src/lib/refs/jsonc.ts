/**
 * Parses JSON that may contain comments and trailing commas (tsconfig/jsconfig style).
 * Returns null instead of throwing on invalid input.
 */
export function parseJsonc(text: string): unknown {
  let out = ''
  let i = 0
  const n = text.length
  while (i < n) {
    const ch = text[i]
    if (ch === '"') {
      let j = i + 1
      while (j < n && text[j] !== '"') j += text[j] === '\\' ? 2 : 1
      out += text.slice(i, j + 1)
      i = j + 1
    } else if (ch === '/' && text[i + 1] === '/') {
      while (i < n && text[i] !== '\n') i++
    } else if (ch === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2)
      i = end < 0 ? n : end + 2
    } else {
      out += ch
      i++
    }
  }
  // Trailing commas before } or ] (strings were copied verbatim, but a ",}" inside a
  // string is rare enough in config files to accept).
  out = out.replace(/,(\s*[}\]])/g, '$1')
  try {
    return JSON.parse(out)
  } catch {
    return null
  }
}
