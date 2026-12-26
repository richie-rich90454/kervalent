import { launchChromium } from './chromium.mjs'
import { pathToFileURL } from 'node:url'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('tmp/views', { recursive: true })
const browser = await launchChromium({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
const url = pathToFileURL('dist/Kervalent.html').href
const p = await browser.newPage({
  viewport: { width: 1120, height: 700 },
  offline: true,
  acceptDownloads: true,
})
p.setDefaultTimeout(19000)
const errors = [],
  shots = [],
  inputs = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
await p.addInitScript(() => {
  const old = AudioContext.prototype.createAnalyser
  AudioContext.prototype.createAnalyser = function () {
    window.scope = old.call(this)
    return window.scope
  }
  const orig = WebGL2RenderingContext.prototype.drawElements
  window.draws = 0
  WebGL2RenderingContext.prototype.drawElements = function (...a) {
    window.draws++
    return orig.apply(this, a)
  }
  window.frames = []
  window.timeline = []
  let t = 0
  function mark(a) {
    if (t) frames.push(a - t)
    t = a
    requestAnimationFrame(mark)
  }
  requestAnimationFrame(mark)
  document.addEventListener(
    'click',
    () => {
      const s = performance.now()
      requestAnimationFrame(() => timeline.push(performance.now() - s))
    },
    true,
  )
})
const click = async (id) => {
  inputs.push(id)
  console.log(id)
  await p.click(id)
  assert.equal(
    await p.evaluate(() => {
      const ids = Array.from(document.querySelectorAll('[id]'), (el) => el.id)
      return ids.length - new Set(ids).size
    }),
    0,
    'Duplicate ID following ' + id,
  )
}
const snap = async (name) => {
  console.log('checking', name)
  await p.screenshot({ path: 'tmp/views/' + name + '.jpg', quality: 89 })
  shots.push(name)
}
const run = (p) =>
  p.evaluate(() => {
    let a = new Float32Array(scope.fftSize)
    scope.getFloatTimeDomainData(a)
    return Math.max(...a)
  })
const change = async (id, v) =>
  p.locator(id).evaluate((e, v) => {
    e.value = v
    e.dispatchEvent(new Event('input', { bubbles: true }))
  }, v)
try {
  await p.goto(url)
  await p.waitForSelector('.label')
  await click('#pause')
  await snap('world')
  await p.waitForTimeout(1900)
  const perf = await p.evaluate(() => ({
    frameMs: frames.slice(1),
    load: performance.getEntriesByType('navigation')[0].loadEventEnd,
    firstPaint: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
    heap: performance.memory?.usedJSHeapSize,
  }))
  await click('#settings')
  await snap('settings')
  for (const id of ['master', 'music', 'sea', 'effects']) await change('#' + id, 57)
  for (const id of ['motion', 'contrast', 'labels', 'day']) {
    await click('#' + id)
    await click('#' + id)
  }
  await p.selectOption('#quality', 'Low')
  await click('#silent')
  await p.waitForTimeout(550)
  const mute = await run(p)
  await click('#silent')
  await p.waitForTimeout(380)
  const audible = await run(p)
  assert(mute < 0.0001 && audible > 0.0001 && audible < 1)
  await click('#close')
  await click('#help')
  await snap('guide')
  await click('#close')
  await click('[data-select="0"]')
  await click('#rotate')
  await click('#anchor')
  await click('#details')
  await snap('port')
  assert.match(await p.innerText('#paper'), /Ward 1/)
  await click('#close')
  await click('#anchor')
  await click('#forecast')
  await p.keyboard.press('ArrowRight')
  await snap('outlook')
  assert.match(await p.innerText('#paper'), /Forecast/)
  await click('#accept')
  await click('#files')
  await click('#saveNow')
  await snap('storage')
  const promise = p.waitForEvent('download')
  await click('#export')
  const dl = await promise
  const bytes = readFileSync(await dl.path())
  const save = JSON.parse(bytes)
  assert.deepEqual(
    save.events.map((x) => x.op),
    ['rotate', 'anchor', 'anchor', 'move'],
  )
  await p.setInputFiles('#read', {
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version":-1}'),
  })
  await p.waitForSelector('text=Import rejected')
  await click('#close')
  await click('#files')
  await p.setInputFiles('#read', { name: 'ok.json', mimeType: 'application/json', buffer: bytes })
  await p.waitForSelector('dialog', { state: 'hidden' })
  await click('#history')
  await snap('chronicle')
  await click('#replay')
  await snap('replay')
  await click('#seekNow')
  await click('#forkReplay')
  await p.waitForSelector('dialog', { state: 'hidden' })
  await click('#history')
  assert.match(await p.innerText('#paper'), /Parent timelines/)
  await click('#undo')
  await p.waitForSelector('dialog', { state: 'hidden' })
  await click('#history')
  assert.match(await p.innerText('#paper'), /3 decisions/)
  await click('#close')
  await click('#files')
  await click('[data-delete="0"]')
  await click('[data-erase="0"]')
  await click('[data-load="0"]')
  await p.waitForSelector('dialog', { state: 'hidden' })
  await click('#menu')
  await snap('menu')
  await click('#journey')
  await snap('journey')
  await click('[data-level="6"]')
  await click('#pause')
  await click('[data-select="0"]')
  await click('#sever')
  await click('#history')
  assert.match(await p.innerText('#paper'), /cut its span/)
  await click('#close')
  await click('#bind')
  if (await p.locator('dialog').isVisible()) await click('[data-edge="1"]')
  await click('#in')
  await click('#out')
  await p.keyboard.press('q')
  await click('#north')
  await click('#menu')
  await click('#survival')
  await snap('survival')
  await click('#menu')
  await click('#daily')
  await snap('daily')
  await click('#menu')
  await click('#sandbox')
  await snap('sandbox')
  await p.fill('#seed', '37201')
  await change('#count', 10)
  await change('#towns', 15)
  await click('#begin')
  await click('#pause')
  await click('#menu')
  await click('#editWorld')
  await click('#addGoods')
  await click('#menu')
  await click('#editWorld')
  await click('#addPeople')
  await click('#menu')
  await click('#editWorld')
  await change('#weather', 1.4)
  await click('#setConditions')
  await click('[data-select="2"]')
  await click('#forecast')
  await click('#anchor')
  await p.waitForSelector('#accept')
  await click('#cancel')
  await click('[data-speed="4"]')
  await p.waitForTimeout(3900)
  await click('#pause')
  await snap('storm')
  for (let i = 0; i < 5; i++) {
    await click('#layers')
    await click('[data-layer="' + i + '"]')
    await p.waitForTimeout(120)
  }
  await click('#lab')
  const readings = []
  for (let j = 0; j < 6; j++) {
    await click('[data-lab="' + j + '"]')
    await snap('science' + j)
    readings.push(await p.innerText('#paper'))
  }
  await click('#close')
  const input = await p.evaluate(() => timeline)
  const mobile = await browser.newPage({
    viewport: { width: 820, height: 1060 },
    hasTouch: true,
    offline: true,
  })
  mobile.on('pageerror', (e) => errors.push(e.message))
  await mobile.goto(url)
  await mobile.tap('#pause')
  await mobile.tap('[data-select="0"]')
  await mobile.tap('#anchor')
  assert.match(await mobile.innerText('#inspect'), /Anchored/)
  await mobile.screenshot({ path: 'tmp/views/tablet.jpg' })
  await mobile.setViewportSize({ width: 390, height: 844 })
  await mobile.tap('#dismiss')
  await mobile.screenshot({ path: 'tmp/views/phone.jpg' })
  await mobile.close()
  assert.deepEqual(errors, [])
  const result = {
    browser: browser.version(),
    ...perf,
    inputs,
    shots,
    readings,
    input,
    mute,
    audible,
    errors,
  }
  writeFileSync('tmp/browser.json', JSON.stringify(result, null, 2))
  console.log('OK', shots.length, 'screens', inputs.length, 'clicks', mute, audible, readings.at(-1))
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
