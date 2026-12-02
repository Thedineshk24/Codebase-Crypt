/**
 * Records the live Crypt, one clip per story beat.
 * Run from the repo root: node video/scripts/record.mjs
 */
import { chromium } from 'playwright'
import { mkdir, rename } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outDir = path.join(root, 'public', 'clips')
const BASE = 'https://codebase-crypt.vercel.app'
const STORY = `${BASE}/crypt/codebase-crypt/haunted-checkout`
const WIDTH = 1920
const HEIGHT = 1080

async function shot(name, run) {
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: 1,
    colorScheme: 'dark',
    recordVideo: { dir: outDir, size: { width: WIDTH, height: HEIGHT } },
  })
  const page = await context.newPage()
  page.setDefaultTimeout(25000)
  try {
    await run(page)
  } catch (err) {
    await page.screenshot({ path: path.join(outDir, `${name}-failed.png`), fullPage: false }).catch(() => {})
    throw new Error(`${name} failed: ${err instanceof Error ? err.message : err}`)
  }
  const video = page.video()
  await context.close()
  await browser.close()
  const src = await video.path()
  const dest = path.join(outDir, `${name}.webm`)
  await rename(src, dest)
  console.log('wrote', dest)
}

const hold = (page, ms) => page.waitForTimeout(ms)

async function scrub(page, from, to, stepMs) {
  const range = page.locator('input[type="range"]')
  await range.waitFor()
  const dir = to >= from ? 1 : -1
  for (let i = from; dir > 0 ? i <= to : i >= to; i += dir) {
    await range.evaluate((el, value) => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
      setter.call(el, String(value))
      el.dispatchEvent(new Event('input', { bubbles: true }))
      el.dispatchEvent(new Event('change', { bubbles: true }))
    }, i)
    await hold(page, stepMs)
  }
}

await mkdir(outDir, { recursive: true })

const only = new Set(process.argv.slice(2))
const wanted = (name) => only.size === 0 || only.has(name)

if (wanted('opening')) await shot('opening', async (page) => {
  await page.goto(STORY, { waitUntil: 'networkidle' })
  await page.getByText('Haunted', { exact: true }).first().waitFor()
  await hold(page, 500)
  await page.keyboard.press('Escape')
  await hold(page, 8000)
})

if (wanted('landing')) await shot('landing', async (page) => {
  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.getByRole('heading', { name: /haunted crypt/i }).waitFor()
  await hold(page, 3000)
  await page.getByRole('heading', { name: /Haunting Grades/i }).scrollIntoViewIfNeeded()
  await hold(page, 3500)
  await page.getByRole('heading', { name: 'Ghost', exact: true }).scrollIntoViewIfNeeded()
  await hold(page, 4500)
})

if (wanted('summon')) await shot('summon', async (page) => {
  await page.goto(BASE, { waitUntil: 'networkidle' })
  const input = page.locator('#repo-url')
  await input.click()
  await input.pressSequentially('codebase-crypt/haunted-checkout', { delay: 55 })
  await hold(page, 700)
  await page.getByRole('button', { name: 'Summon Crypt' }).click()
  await page.getByText('codebase-crypt/haunted-checkout').first().waitFor()
  await page.getByRole('button', { name: 'All' }).waitFor()
  await hold(page, 4500)
})

if (wanted('map')) await shot('map', async (page) => {
  await page.goto(STORY, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'All' }).waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'All' }).click()
  await hold(page, 8000)
})

if (wanted('filters')) await shot('filters', async (page) => {
  await page.goto(STORY, { waitUntil: 'networkidle' })
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /^Ghosts/ }).click()
  await hold(page, 2600)
  await page.getByRole('button', { name: /^Cursed Relics/ }).click()
  await hold(page, 2600)
  await page.getByRole('button', { name: /^Tombstones/ }).click()
  await hold(page, 2600)
  await page.getByRole('button', { name: /^All/ }).click()
  await hold(page, 1400)
  await page.getByLabel('Search files').fill('checkout')
  await hold(page, 4000)
})

if (wanted('seance')) await shot('seance', async (page) => {
  await page.goto(STORY, { waitUntil: 'networkidle' })
  await page.keyboard.press('Escape')
  const range = page.locator('input[type="range"]')
  await range.waitFor()
  const max = Number(await range.getAttribute('max'))
  await hold(page, 1600)
  await scrub(page, max, 0, 420)
  await hold(page, 2000)
  await scrub(page, 0, max, 480)
  await hold(page, 2200)
})

if (wanted('inspector')) await shot('inspector', async (page) => {
  await page.goto(`${STORY}?file=src%2Fcheckout.ts&filter=cursed-relic`, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Exorcise with Kiro Spec' }).waitFor()
  await hold(page, 12000)
})

if (wanted('exorcise')) await shot('exorcise', async (page) => {
  await page.goto(`${STORY}?file=src%2Fcheckout.ts&filter=cursed-relic`, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Exorcise with Kiro Spec' }).click()
  await page.getByRole('tab', { name: 'requirements.md' }).waitFor({ timeout: 20000 })
  await hold(page, 3500)
  await page.getByRole('tab', { name: 'design.md' }).click()
  await hold(page, 2800)
  await page.getByRole('tab', { name: 'tasks.md' }).click()
  await hold(page, 2800)
  await page.getByRole('button', { name: 'Copy', exact: true }).click()
  await hold(page, 1600)
  await page.getByRole('button', { name: 'Download .zip' }).click()
  await hold(page, 2200)
})

if (wanted('final')) await shot('final', async (page) => {
  await page.goto(`${STORY}?file=src%2Fcheckout.ts&filter=cursed-relic`, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Exorcise with Kiro Spec' }).click()
  await page.getByRole('tab', { name: 'requirements.md' }).waitFor({ timeout: 20000 })
  await page.getByRole('dialog', { name: 'Exorcise with Kiro Spec' }).getByLabel('Close').click()
  await page.getByText('Exorcised', { exact: true }).first().waitFor()
  await hold(page, 7000)
})

console.log('done')
