import { firefox, webkit, chromium } from 'playwright'
import { launchChromium } from './chromium.mjs'
import { pathToFileURL } from 'node:url'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('tmp', { recursive: true })
const result = {}
for (const engine of [firefox, webkit, chromium]) {
  const key = engine.name()
  let b
  try {
    const bin = key === 'webkit' && process.env.WEBKIT_BINARY
    const options = {
      ...(bin ? { executablePath: bin } : {}),
      ...(key === 'chromium' ? { args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] } : {}),
      firefoxUserPrefs: { 'webgl.force-enabled': true, 'webgl.disabled': false },
    }
    b = await (key === 'chromium' ? launchChromium(options) : engine.launch(options))
    const p = await b.newPage({ viewport: { width: 980, height: 640 }, offline: key !== 'webkit' })
    p.setDefaultTimeout(18000)
    const errors = [],
      pageErrors = []
    p.on('pageerror', (e) => pageErrors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await p.goto(pathToFileURL('dist/Kervalent.html').href)
    await p.waitForTimeout(1200)
    if (await p.locator('#pause').count()) {
      await p.click('#pause')
      await p.click('[data-select="0"]')
      await p.click('#anchor')
      await p.screenshot({ path: 'tmp/' + key + '.png' })
      const info = await p.innerText('#inspect')
      result[key] = { version: b.version(), anchored: info.includes('Anchored'), errors, pageErrors }
    } else
      result[key] = {
        version: b.version(),
        fallback: (await p.innerText('body')).slice(0, 180),
        errors,
        pageErrors,
      }
  } catch (e) {
    result[key] = { failed: e.message.slice(0, 300) }
  } finally {
    await b?.close()
  }
}
console.log(result)
writeFileSync('tmp/ports.json', JSON.stringify(result, null, 2))
for (const engine of ['firefox', 'webkit', 'chromium']) {
  const check = result[engine]
  assert(check, engine + ' did not run')
  assert(!check.failed, engine + ' failed: ' + check.failed)
  if (check.anchored) {
    assert.deepEqual(check.pageErrors, [], engine + ' reported uncaught page errors')
    assert.deepEqual(check.errors, [], engine + ' reported browser errors')
  } else {
    assert(engine === 'firefox' && process.env.CI === 'true', engine + ' did not anchor an island')
    assert.match(check.fallback, /Kervalent needs WebGL 2/, 'Firefox fallback message was not shown')
    assert(
      check.pageErrors.length > 0 &&
        check.pageErrors.every((error) => /THREE\.WebGLRenderer: Error creating WebGL context\./.test(error)),
      'Firefox did not stop with only the expected WebGL initialization error',
    )
    assert(check.errors.length > 0, 'Firefox fallback did not report the missing WebGL adapter')
    assert(
      check.errors.every((error) => /WebGL.*context|context.*WebGL/i.test(error)),
      'Firefox reported an unrelated console error',
    )
  }
}
