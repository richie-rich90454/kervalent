import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const viewport = { width: 1152, height: 720 }
mkdirSync('tmp/video', { recursive: true })
const browser = await chromium.launch({
  args: [
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--autoplay-policy=no-user-gesture-required',
  ],
})
const p = await browser.newPage({
  viewport,
  recordVideo: { dir: 'tmp/video', size: viewport },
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
  writeFileSync('tmp/video/marks.json', JSON.stringify(markers))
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
  await p.mouse.move(268, 372)
  await wait(550)
  await mark('start')
  await wait(1250)
  await p.mouse.down()
  await p.mouse.move(385, 372, { steps: 12 })
  await p.mouse.up()
  await mark('move')
  await wait(550)
  await click('#bind')
  if (await p.locator('dialog').isVisible()) await click('[data-edge="1"]')
  await wait(420)
  await click('[data-speed="1"]')
  await p.mouse.move(805, 469)
  await wait(2400)
  await shot('crossing')
  await p.waitForSelector('#next')
  await mark('won')
  await wait(1220)
  await click('#cancel')
  await click('[data-select="1"]')
  await click('#details')
  await wait(1460)
  await click('#close')
  await click('#forecast')
  await click('#sever')
  await p.waitForSelector('#accept')
  await wait(2060)
  await shot('forecast')
  await click('#accept')
  await wait(580)
  await click('#history')
  await p.locator('#seek').focus()
  await p.keyboard.press('Home')
  await p.keyboard.press('ArrowRight')
  await p.keyboard.press('ArrowRight')
  await wait(1050)
  await click('#branch')
  await p.waitForSelector('dialog', { state: 'hidden' })
  await wait(1220)
  await click('[data-speed="2"]')
  await p.waitForSelector('#next')
  await click('#cancel')
  await click('#layers')
  await click('[data-layer="3"]')
  await click('#in')
  await wait(1150)
  await p.keyboard.press('q')
  await wait(900)
  await click('#lab')
  await click('[data-lab="3"]')
  await wait(1300)
  await click('#close')
  await click('#north')
  await click('#in')
  await p.keyboard.press('e')
  await wait(1300)
  await mark('end')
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
  writeFileSync('tmp/video/sound.webm', Buffer.from(sound, 'base64'))
} finally {
  const video = p.video()
  await p.close()
  await video.saveAs('tmp/video/play.webm')
  await browser.close()
}
