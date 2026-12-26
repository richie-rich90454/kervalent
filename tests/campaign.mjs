import { launchChromium } from './chromium.mjs'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { config, VERSION, missions } from '../src/world.ts'
const browser = await launchChromium({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
const p = await browser.newPage({ viewport: { width: 960, height: 620 }, offline: true })
const errors = []
p.setDefaultTimeout(25000)
p.on('pageerror', (e) => errors.push(e.message))
const reports = []
fs.mkdirSync('tmp', { recursive: true })
const read = JSON.parse(fs.readFileSync('docs/numerics.json'))
const click = (id) => p.locator('#' + id).click()
async function restore(trail) {
  await click('files')
  await p.setInputFiles('#read', {
    name: 'test.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(trail)),
  })
  await p.waitForSelector('dialog', { state: 'hidden' })
}
try {
  await p.goto(pathToFileURL('dist/Kervalent.html').href)
  await click('pause')
  for (const [i, t] of read.scenarios.entries()) {
    await restore({
      version: VERSION,
      cfg: config(i),
      end: t.week,
      ancestors: [],
      events: t.moves.map((m) => ({ ...m, t: 0 })),
    })
    const goal = await p.innerText('#mission'),
      text = await p.innerText('#progress')
    assert.equal(goal, missions[i][0])
    assert.equal(text, 'Completed in week ' + t.week)
    console.log(goal, text)
    reports.push({ goal, text })
  }
  const context = await p.evaluate(async () => {
    const canvas = document.querySelector('canvas'),
      gl = canvas.getContext('webgl2')
    const ext = gl.getExtension('WEBGL_lose_context')
    if (!ext) return 'extension absent'
    const lost = new Promise((r) => canvas.addEventListener('webglcontextlost', r, { once: true }))
    ext.loseContext()
    await lost
    const seen = document.getElementById('notice').textContent
    const restored = new Promise((r) => canvas.addEventListener('webglcontextrestored', r, { once: true }))
    await new Promise((r) => setTimeout(r, 300))
    ext.restoreContext()
    await restored
    return [seen, document.getElementById('notice').textContent]
  })
  if (Array.isArray(context)) {
    assert.match(context[0], /interrupted/)
    assert.match(context[1], /restored/)
  }
  await restore({
    version: VERSION,
    cfg: { ...config(0, 'Sandbox', 721), count: 48, towns: 120, weather: 0.62 },
    end: 10,
    ancestors: [],
    events: [],
  })
  await p.waitForTimeout(1300)
  await click('lab')
  await p.click('[data-lab="5"]')
  const runtime = await p.innerText('#paper')
  await click('close')
  await click('history')
  const history = await p.innerText('#paper')
  assert.match(history, /721/)
  await click('close')
  assert.deepEqual(errors, [])
  fs.writeFileSync('tmp/campaign.json', JSON.stringify({ reports, context, runtime, errors }, null, 2))
  console.log(context, runtime)
} finally {
  await browser.close()
}
