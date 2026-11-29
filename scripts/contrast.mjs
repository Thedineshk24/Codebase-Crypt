// WCAG 2.x contrast check. Alpha is composited over the background first.
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const lin = (c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
const over = (fg, a, bg) => fg.map((c, i) => c * a + bg[i] * (1 - a))
const C = { bone: '#F4F1EA', ghost: '#00E5FF', cursed: '#FF6B2B', tomb: '#F59E0B', healthy: '#8B5CF6', violet400: '#A78BFA', red400: '#F87171', obsidian: '#0B0A10', stone: '#151320' }
const obs = hex(C.obsidian), stone = hex(C.stone)
const stone90 = over(stone, 0.9, obs) // HUD bg-stone/90 over obsidian page
const BG = { obsidian: obs, stone, 'stone/90': stone90 }
// [where, text class, color, alpha, bg, large?]
const rows = [
  ['Landing h1/h2', 'text-bone', 'bone', 1, 'obsidian', true],
  ['Landing h1 accent', 'text-ghost', 'ghost', 1, 'obsidian', true],
  ['Landing subtitle', 'text-bone/80', 'bone', 0.8, 'obsidian'],
  ['Summon label', 'text-bone', 'bone', 1, 'obsidian'],
  ['Summon hint/error', 'text-cursed', 'cursed', 1, 'obsidian'],
  ['Input text', 'text-bone', 'bone', 1, 'stone'],
  ['Input placeholder', 'placeholder:text-bone/60', 'bone', 0.6, 'stone'],
  ['Demo card title/muted', 'text-bone/80', 'bone', 0.8, 'stone'],
  ['Demo card ghost/relic/tomb', 'text-ghost', 'ghost', 1, 'stone'],
  ['Demo card relic', 'text-cursed', 'cursed', 1, 'stone'],
  ['Demo card tomb', 'text-tomb', 'tomb', 1, 'stone'],
  ['HUD text', 'text-bone', 'bone', 1, 'stone/90'],
  ['HUD language badge', 'text-bone/80', 'bone', 0.8, 'stone/90'],
  ['HUD grade sanctified', 'text-violet-400', 'violet400', 1, 'stone/90'],
  ['HUD grade restless', 'text-tomb', 'tomb', 1, 'stone/90'],
  ['HUD grade haunted', 'text-cursed', 'cursed', 1, 'stone/90'],
  ['HUD grade cursed', 'text-red-400', 'red400', 1, 'stone/90'],
  ['HUD filter button (ghost bg)', 'text-obsidian on bg-ghost', 'obsidian', 1, 'ghost'],
  ['HUD search placeholder', 'placeholder:text-bone/60', 'bone', 0.6, 'stone'],
  ['Map node text', 'text-[#F4F1EA]', 'bone', 1, 'obsidian'],
  ['Map chamber label', 'text-[#F4F1EA]/80', 'bone', 0.8, 'stone'],
  ['Map stale badge', 'text-tomb', 'tomb', 1, 'obsidian'],
  ['Drawer metric label', 'text-bone/70', 'bone', 0.7, 'stone'],
  ['Drawer path / unit', 'text-bone/70', 'bone', 0.7, 'stone'],
  ['Drawer reasons/todo text', 'text-bone/90', 'bone', 0.9, 'stone'],
  ['Drawer TODO line no.', 'text-bone/60', 'bone', 0.6, 'stone'],
  ['Drawer badge ghost', 'text-ghost', 'ghost', 1, 'stone'],
  ['Drawer badge relic', 'text-cursed', 'cursed', 1, 'stone'],
  ['Drawer badge tombstone', 'text-tomb', 'tomb', 1, 'stone'],
  ['Drawer badge healthy', 'text-violet-400', 'violet400', 1, 'stone'],
  ['Drawer title', 'text-bone', 'bone', 1, 'stone', true],
  ['ErrorCard title', 'text-bone', 'bone', 1, 'stone', true],
  ['ErrorCard repo', 'text-ghost', 'ghost', 1, 'stone'],
  ['ErrorCard message', 'text-bone/80', 'bone', 0.8, 'stone'],
  ['Exorcise content', 'text-bone/90', 'bone', 0.9, 'stone'],
  ['Exorcise description', 'text-bone/70', 'bone', 0.7, 'stone'],
  ['Exorcise tab inactive', 'text-bone/60', 'bone', 0.6, 'stone'],
  ['Exorcise tab active', 'text-bone', 'bone', 1, 'stone'],
  ['Exorcise error', 'text-cursed', 'cursed', 1, 'stone'],
  ['Shimmer (static)', 'rgba(244,241,234,.7)', 'bone', 0.7, 'stone'],
]
console.log('| Where | Class | Ratio | Need | Result |\n|---|---|---|---|---|')
let fail = 0
for (const [w, cls, c, a, b, large] of rows) {
  const bg = BG[b] ?? hex(C[b])
  const fg = over(hex(C[c]), a, bg)
  const l1 = lum(fg), l2 = lum(bg)
  const r = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
  const need = large ? 3 : 4.5
  if (r < need) fail++
  console.log(`| ${w} | \`${cls}\` on ${b} | ${r.toFixed(2)} | ${need} | ${r >= need ? 'pass' : 'FAIL'} |`)
}
console.log(`\nfailures: ${fail}`)
process.exit(fail ? 1 : 0)
