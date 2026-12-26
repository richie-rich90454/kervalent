import { launchChromium } from './chromium.mjs'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
mkdirSync('tmp', { recursive: true })
const browser = await launchChromium({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
const p = await browser.newPage({ viewport: { width: 1280, height: 800 }, offline: true })
p.setDefaultTimeout(22000)
const errors = []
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
})
await p.goto(pathToFileURL('dist/Kervalent.html').href)
await p.click('#pause')
await p.mouse.move(313, 403)
await p.mouse.down()
await p.mouse.move(438, 405, { steps: 5 })
await p.mouse.up()
await p.screenshot({ path: 'tmp/drag.png' })
await p.click('#bind')
if (await p.locator('dialog').isVisible()) await p.click('[data-edge="1"]')
console.log(await p.innerText('#progress'))
assert.match(await p.innerText('#progress'), /^Bound/)
const output = await p.evaluate(() => {
  let a = new Float32Array(scope.fftSize)
  scope.getFloatTimeDomainData(a)
  return Math.max(...a)
})
console.log('Web Audio peak', output)
assert(output > 0 && output < 1)
await p.click('[data-speed="4"]')
await p.waitForSelector('#next')
console.log(await p.locator('#paper').innerText())
await p.screenshot({ path: 'tmp/win.png' })
assert.deepEqual(errors, [])
await browser.close()
