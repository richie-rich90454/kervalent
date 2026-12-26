import assert from 'node:assert/strict'
import { launchChromium } from './chromium.mjs'
import fs from 'node:fs'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
const origin = 'http://127.0.0.1:4387',
  base = '/Kervalent/',
  site = origin + base
const env = { ...process.env, SITE_URL: site, BASE_PATH: base, PORT: '4387' }
fs.mkdirSync('tmp', { recursive: true })
execFileSync(process.execPath, ['tools/build.mjs'], { env })
const server = spawn(process.execPath, ['tools/serve.mjs'], { env })
await once(server.stdout, 'data')
let b
try {
  const map = await (await fetch(site + 'sitemap.xml')).text()
  const paths = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  assert.equal(paths.length, 13)
  const robots = await (await fetch(site + 'robots.txt')).text()
  assert(robots.includes(site + 'sitemap.xml'))
  b = await launchChromium({ args: ['--enable-unsafe-swiftshader'] })
  const p = await b.newPage({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } })
  const titles = new Set(),
    descs = new Set(),
    links = new Set(),
    stats = []
  for (const url of paths) {
    assert(url.startsWith(site))
    const res = await p.goto(url)
    assert.equal(res.status(), 200)
    const audit = await p.evaluate(() => ({
      title: document.title,
      lang: document.documentElement.lang,
      h1: document.querySelectorAll('h1').length,
      desc: document.querySelector('meta[name=description]')?.content,
      author: document.querySelector('meta[name=author]')?.content,
      canonical: document.querySelector('link[rel=canonical]')?.href,
      og: document.querySelector('meta[property="og:image"]')?.content,
      links: [...document.querySelectorAll('a[href],link[href],img,video source,track')]
        .map((a) => a.href || a.src)
        .filter(Boolean),
      badImages: document.querySelectorAll('img:not([alt])').length,
      schema: JSON.parse(document.querySelector('[type="application/ld+json"]').textContent)['@graph'],
      words: document.body.innerText.split(/\s+/).length,
    }))
    assert.equal(audit.lang, 'en')
    assert(audit.title && !titles.has(audit.title))
    titles.add(audit.title)
    assert.equal(audit.h1, 1)
    assert(audit.desc && !descs.has(audit.desc))
    assert.equal(audit.author, 'richie-rich90454')
    descs.add(audit.desc)
    assert.equal(audit.canonical, url)
    assert.equal(audit.og, site + 'harbor.jpg')
    assert.equal(audit.badImages, 0)
    assert(audit.schema.length)
    assert(audit.schema.some((o) => o.author?.name === 'richie-rich90454'))
    if (url === site + 'guide/') assert(audit.words > 1000, 'the published player guide should be complete')
    audit.links.forEach((a) => links.add(a))
    if (url === site) await p.screenshot({ path: 'tmp/home.jpg' })
    await p.setViewportSize({ width: 390, height: 844 })
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    assert(overflow < 2, url + ' mobile overflow ' + overflow)
    if (url === site) await p.screenshot({ path: 'tmp/home-mobile.jpg' })
    await p.setViewportSize({ width: 1440, height: 900 })
    stats.push({
      page: url.slice(site.length) || '/',
      title: audit.title,
      schema: audit.schema.map((o) => o['@type']),
      words: audit.words,
      overflow,
    })
  }
  for (const link of links)
    if (link.startsWith(origin)) {
      assert(link.startsWith(site), link)
      const res = await fetch(link, { method: 'HEAD' })
      assert.equal(res.status, 200, link)
    }
  assert.equal((await fetch(site + 'absent/no/')).status, 404)
  const result = {
    mode: 'Local HTTP subdirectory fixture, JavaScript disabled',
    stats,
    links: links.size,
    checked404: true,
  }
  const play = await b.newPage({ viewport: { width: 990, height: 670 } })
  await play.goto(site + 'play/')
  await play.waitForSelector('.label', { timeout: 10000 })
  await play.click('#pause')
  await play.click('[data-select="0"]')
  await play.click('#anchor')
  assert.match(await play.innerText('#inspect'), /Anchored/)
  result.hostedPlay = true
  fs.writeFileSync('tmp/site.json', JSON.stringify(result, null, 2))
  console.log(
    'Passed',
    stats.length,
    'pages,',
    links.size,
    'linked resources, mobile widths, metadata, hosted play and 404',
  )
} finally {
  await b?.close()
  server.kill()
  execFileSync(process.execPath, ['tools/build.mjs'])
}
