import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { config, VERSION } from '../src/world.ts'
import { launchChromium } from '../tests/chromium.mjs'

const windowMs = 10_000,
  windows = 30,
  viewport = { width: 1120, height: 700 },
  browser = await launchChromium({
    args: process.platform === 'win32' ? ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] : [],
  })
try {
  const page = await browser.newPage({ viewport })
  page.setDefaultTimeout(20_000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.goto(pathToFileURL(resolve('dist/Kervalent.html')).href)
  await page.waitForSelector('.label')
  const cfg = { ...config(0, 'Sandbox', 721), count: 48, towns: 120, weather: 0.62 }
  const trail = { version: VERSION, cfg, end: 0, ancestors: [], events: [] }
  await page.click('#files')
  await page.setInputFiles('#read', {
    name: 'hardware-benchmark.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(trail)),
  })
  await page.waitForSelector('dialog', { state: 'hidden' })
  await page.click('#pause')
  await page.waitForTimeout(2_000)

  const samples = []
  for (let index = 0; index < windows; index++) {
    const sample = await page.evaluate(
      (duration) =>
        new Promise((done) => {
          const intervals = []
          let previous
          const started = performance.now()
          function frame(now) {
            if (previous !== undefined) intervals.push(now - previous)
            previous = now
            if (now - started < duration) requestAnimationFrame(frame)
            else {
              intervals.sort((a, b) => a - b)
              done({
                frames: intervals.length,
                p95FrameMs: +intervals[Math.floor((intervals.length - 1) * 0.95)].toFixed(2),
                usedHeapBytes: performance.memory?.usedJSHeapSize ?? null,
              })
            }
          }
          requestAnimationFrame(frame)
        }),
      windowMs,
    )
    samples.push(sample)
    if ((index + 1) % 3 === 0)
      console.log(
        'Measured ' + ((index + 1) * windowMs) / 1000 + ' of ' + (windows * windowMs) / 1000 + ' seconds',
      )
  }

  const webgl = await page.evaluate(() => {
    const gl = document.querySelector('canvas')?.getContext('webgl2')
    const info = gl?.getExtension('WEBGL_debug_renderer_info')
    return {
      context: Boolean(gl),
      debugRendererInfo: Boolean(info),
      renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : null,
    }
  })
  const heaps = samples.map((sample) => sample.usedHeapBytes).filter(Number.isFinite)
  const report = {
    date: new Date().toISOString(),
    gameVersion: VERSION,
    browser: browser.version(),
    viewport,
    scenario: { mode: 'Sandbox', seed: 721, islands: 48, towns: 120, weather: 0.62 },
    webgl,
    metric: 'requestAnimationFrame callback cadence; not display-presented frame timing',
    durationSeconds: (windows * windowMs) / 1000,
    sampleSeconds: windowMs / 1000,
    frames: samples.map((sample) => sample.frames),
    averageFps: +(
      samples.reduce((total, sample) => total + sample.frames, 0) /
      ((windows * windowMs) / 1000)
    ).toFixed(2),
    p95FrameMs: samples.map((sample) => sample.p95FrameMs),
    jsHeapMiB: heaps.length
      ? {
          first: +(heaps[0] / 1048576).toFixed(1),
          last: +(heaps.at(-1) / 1048576).toFixed(1),
          min: +(Math.min(...heaps) / 1048576).toFixed(1),
          max: +(Math.max(...heaps) / 1048576).toFixed(1),
        }
      : null,
    errors,
    thresholds: {
      minimumFramesPerWindow: 590,
      minimumAverageFps: 59.9,
      maximumP95FrameMs: 18,
      maximumHeapGrowthMiB: 10,
    },
  }
  mkdirSync('tmp', { recursive: true })
  writeFileSync('tmp/hardware-benchmark.json', JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report, null, 2))

  assert.equal(webgl.context, true, 'WebGL 2 context was not created')
  assert.equal(webgl.debugRendererInfo, true, 'WebGL renderer details were unavailable')
  assert.equal(typeof webgl.renderer, 'string', 'WebGL renderer name was unavailable')
  assert(webgl.renderer.trim().length > 0, 'WebGL renderer name was empty')
  assert(
    !/swiftshader|llvmpipe|softpipe|warp|microsoft basic render driver|software renderer/i.test(
      webgl.renderer,
    ),
    'Hardware WebGL renderer required',
  )
  assert(
    samples.every((sample) => sample.frames >= report.thresholds.minimumFramesPerWindow),
    'Frame count fell below the 59 FPS floor',
  )
  assert(report.averageFps >= report.thresholds.minimumAverageFps, 'Average frame rate fell below 59.9 FPS')
  assert(
    samples.every((sample) => sample.p95FrameMs <= report.thresholds.maximumP95FrameMs),
    '95th percentile frame time exceeded 18 ms',
  )
  assert.equal(heaps.length, windows, 'Chrome JS heap measurements were unavailable')
  assert(
    report.jsHeapMiB.max - report.jsHeapMiB.first <= report.thresholds.maximumHeapGrowthMiB,
    'JS heap grew by more than 10 MiB',
  )
  assert.deepEqual(errors, [], 'Browser reported runtime errors')
  console.log(
    'Hardware WebGL callback cadence and memory targets passed. Report: tmp/hardware-benchmark.json',
  )
} finally {
  await browser.close()
}
