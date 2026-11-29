// WCAG 2.x contrast check for the design-system tokens.
// Reads the palette from src/app/globals.css (the single source of truth) and checks
// every text token on every surface, plus the dark-on-light pairs components use.
// Usage: node scripts/contrast.mjs   (exit 1 on any pair below 4.5:1)
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/app/globals.css', import.meta.url), 'utf8')
const C = Object.fromEntries(
  [...css.matchAll(/--color-([a-z]+):\s*(#[0-9a-f]{6})/gi)].map(([, k, v]) => [k, v]),
)

const SURFACES = ['void', 'stone', 'raised']
const TEXT = ['bone', 'ash', 'candle', 'ember', 'spectral', 'moss']
// Dark text on a light fill: primary button label (text-void on bg-candle).
const FILLED = [['void', 'candle']]

for (const t of [...SURFACES, ...TEXT]) {
  if (!C[t]) {
    console.error(`missing token --color-${t} in globals.css`)
    process.exit(1)
  }
}

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const lin = (c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
const ratio = (a, b) => {
  const [l1, l2] = [lum(hex(C[a])), lum(hex(C[b]))]
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
}

const NEED = 4.5
const pairs = [
  ...TEXT.flatMap((t) => SURFACES.map((s) => [t, s])),
  ...FILLED,
]

console.log('| Text | Surface | Ratio | Result |\n|---|---|---|---|')
let fail = 0
for (const [t, s] of pairs) {
  const r = ratio(t, s)
  if (r < NEED) fail++
  console.log(`| ${t} | ${s} | ${r.toFixed(2)}:1 | ${r >= NEED ? 'pass' : 'FAIL'} |`)
}
console.log(`\nAA threshold ${NEED}:1, failures: ${fail}`)
process.exit(fail ? 1 : 0)
