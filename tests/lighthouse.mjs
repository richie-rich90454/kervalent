import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { launchChromium } from './chromium.mjs'
import lighthouse from 'lighthouse'
import fs from 'node:fs'
const site = 'http://127.0.0.1:4312/Kervalent/'
const env = { ...process.env, PORT: '4312', BASE_PATH: '/Kervalent/', SITE_URL: site }
fs.mkdirSync('tmp', { recursive: true })
execFileSync(process.execPath, ['tools/build.mjs'], { env })
const server = spawn(process.execPath, ['tools/serve.mjs'], { env })
await once(server.stdout, 'data')
const results = []
const browser = await launchChromium({
  args: ['--remote-debugging-port=9363', '--enable-unsafe-swiftshader'],
})
try {
  for (const part of ['', 'guide/', 'mathematics/']) {
    const report = await lighthouse(site + part, {
      port: 9363,
      logLevel: 'error',
      onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
      maxWaitForLoad: 30000,
    })
    const { lhr } = report
    const data = {
      route: part || '/',
      version: lhr.lighthouseVersion,
      form: lhr.configSettings.formFactor,
      environment: lhr.environment.networkUserAgent,
      scores: Object.fromEntries(Object.entries(lhr.categories).map(([k, v]) => [k, v.score])),
      metrics: {},
      issues: [],
    }
    for (const k of [
      'largest-contentful-paint',
      'cumulative-layout-shift',
      'total-blocking-time',
      'first-contentful-paint',
    ])
      data.metrics[k] = lhr.audits[k].numericValue
    for (const k of new Set(
      Object.values(lhr.categories).flatMap((c) => c.auditRefs.filter((a) => a.weight > 0).map((a) => a.id)),
    )) {
      const a = lhr.audits[k]
      if (a.score !== null && a.score < 0.9)
        data.issues.push([k, a.score, a.displayValue || a.errorMessage || a.title])
    }
    console.log(data)
    results.push(data)
    fs.writeFileSync('tmp/lighthouse.json', JSON.stringify(results, null, 2))
  }
} finally {
  await browser.close()
  server.kill()
  execFileSync(process.execPath, ['tools/build.mjs'])
}
