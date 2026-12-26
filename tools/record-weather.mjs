import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const viewport = { width: 1152, height: 720 }
mkdirSync('tmp/weather', { recursive: true })
const browser = await chromium.launch({
  args: [
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--autoplay-policy=no-user-gesture-required',
  ],
})
const p = await browser.newPage({
  viewport,
  recordVideo: { dir: 'tmp/weather', size: viewport },
  offline: true,
})
p.setDefaultTimeout(22000)
p.on('pageerror', (err) => console.error(err))
await p.addInitScript(() => {
  const output = AudioContext.prototype.createMediaStreamDestination
  AudioContext.prototype.createMediaStreamDestination = function () {
    const out = output.call(this)
    const rec = new MediaRecorder(out.stream, { mimeType: 'audio/webm;codecs=opus' })
    window.chunks = []
    rec.ondataavailable = (e) => chunks.push(e.data)
    window.rec = rec
    rec.start()
    window.audioStart = performance.now()
    return out
  }
  // Pointer visibility for the screen recording.
  const draw = () => {
    const a = document.createElement('div')
    a.style.cssText =
      'position:fixed;top:0;left:0;width:16px;height:16px;pointer-events:none;border:2px solid white;border-radius:100%;background:#15394396;box-shadow:0 1px 4px #0008;z-index:400;display:none'
    document.body.append(a)
    document.addEventListener('pointermove', (e) => {
      a.style.display = 'block'
      a.style.transform = 'translate(' + (e.clientX - 8) + 'px,' + (e.clientY - 8) + 'px)'
    })
    document.addEventListener('pointerdown', () => (a.style.background = '#efaa2a'))
    document.addEventListener('pointerup', () => (a.style.background = '#15394396'))
  }
  window.addEventListener('load', draw)
})
const wait = (ms) => p.waitForTimeout(ms)
const start = Date.now(),
  markers = {}
const mark = async (t) => {
  markers[t] = (Date.now() - start) / 1000
  console.log(t, markers[t])
  writeFileSync('tmp/weather/marks.json', JSON.stringify(markers))
}
const click = async (id) => {
  await p.locator(id).click()
  await mark(id)
}
const shot = async (name) => p.screenshot({ path: 'media/' + name + '.jpg', quality: 92 })
try {
  await p.goto(pathToFileURL('dist/Kervalent.html').href)
  await p.waitForSelector('.label')
  await click('#pause')
  await click('#menu')
  await click('#sandbox')
  await p.fill('#seed', '12221')
  for (const [id, v] of [
    ['#count', 6],
    ['#weather', 1.4],
    ['#current', 0.22],
  ])
    await p.locator(id).evaluate((e, v) => {
      e.value = v
      e.dispatchEvent(new Event('input', { bubbles: true }))
    }, v)
  await click('#begin')
  await click('[data-speed="4"]')
  await p.mouse.move(580, 354)
  await p.mouse.down()
  await p.mouse.move(586, 535, { steps: 6 })
  await p.mouse.up()
  await click('#in')
  await click('#in')
  await p.waitForFunction(() => /W(1[6-9]|2.)/.test(document.getElementById('date').textContent))
  await click('[data-speed="1"]')
  await mark('beginShot')
  await p.mouse.move(720, 505)
  await p.mouse.down({ button: 'right' })
  await p.mouse.move(680, 471, { steps: 7 })
  await p.mouse.up({ button: 'right' })
  await wait(1100)
  await shot('rain')
  await click('#in')
  await wait(2200)
  await mark('finish')
  const sound = await p.evaluate(async () => {
    let ended = new Promise((r) => (rec.onstop = r))
    rec.stop()
    await ended
    const buf = await new Blob(chunks).arrayBuffer(),
      bytes = new Uint8Array(buf)
    let data = ''
    for (let i = 0; i < bytes.length; i += 32768) data += String.fromCharCode(...bytes.slice(i, i + 32768))
    return btoa(data)
  })
  writeFileSync('tmp/weather/sound.webm', Buffer.from(sound, 'base64'))
} finally {
  const video = p.video()
  await p.close()
  await video.saveAs('tmp/weather/play.webm')
  await browser.close()
}
