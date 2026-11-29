// Screenshot pages at desktop and phone sizes for visual issue review.
// Usage: node scripts/shots.mjs <issue> <path> [path...]
//   BASE_URL defaults to http://localhost:3000. Output: docs/screenshots/<issue>/<slug>-<size>.png
// Options via env: WAIT_MS (default 2500) to let reveals and fog settle; GRAYSCALE=1 adds a grayscale desktop shot.
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const [issue, ...paths] = process.argv.slice(2)
if (!issue || paths.length === 0) {
  console.error('Usage: node scripts/shots.mjs <issue> <path> [path...]')
  process.exit(1)
}
const BASE = process.env.BASE_URL ?? 'http://localhost:3000'
const WAIT = Number(process.env.WAIT_MS ?? 2500)
const SIZES = [
  { name: 'desktop', width: 1440, height: 900, isMobile: false },
  { name: 'phone', width: 390, height: 844, isMobile: true },
]
const outDir = `docs/screenshots/${issue}`
mkdirSync(outDir, { recursive: true })

const slug = (p) => p.replace(/^\/+|\/+$/g, '').replace(/[^a-z0-9]+/gi, '-') || 'home'
const browser = await chromium.launch()
const errors = []
for (const size of SIZES) {
  const ctx = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    deviceScaleFactor: 2,
    isMobile: size.isMobile,
    hasTouch: size.isMobile,
  })
  for (const p of paths) {
    const page = await ctx.newPage()
    page.on('pageerror', (e) => errors.push(`${size.name} ${p}: ${e.message}`))
    page.on('console', (m) => m.type() === 'error' && errors.push(`${size.name} ${p}: console ${m.text()}`))
    await page.goto(BASE + p, { waitUntil: 'networkidle' })
    await page.waitForTimeout(WAIT)
    const file = `${outDir}/${slug(p)}-${size.name}.png`
    await page.screenshot({ path: file })
    console.log(file)
    if (process.env.GRAYSCALE && size.name === 'desktop') {
      await page.addStyleTag({ content: 'html{filter:grayscale(1)}' })
      await page.screenshot({ path: `${outDir}/${slug(p)}-grayscale.png` })
      console.log(`${outDir}/${slug(p)}-grayscale.png`)
    }
    await page.close()
  }
  await ctx.close()
}
await browser.close()
if (errors.length) {
  console.error('Page errors:\n' + errors.join('\n'))
  process.exit(2)
}
