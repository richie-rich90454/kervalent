import fs from 'node:fs'
import { gzipSync } from 'node:zlib'
import { zipSync } from 'fflate'
import { marked } from 'marked'
import katex from 'katex'
import { missions, VERSION } from '../src/world.ts'
const read = (p) => fs.readFileSync(p, 'utf8')
const put = (p, s) => fs.writeFileSync('dist/' + p, s)
const copy = (p, q) => fs.copyFileSync(p, 'dist/' + q)
const base = process.env.BASE_PATH || '/'
let url = process.env.SITE_URL || ''
if (!url && process.env.SITE_ORIGIN) {
  const origin = new URL(process.env.SITE_ORIGIN)
  if (origin.href !== origin.origin + '/' || !base.startsWith('/') || base.startsWith('//'))
    throw Error('Invalid deployment configuration')
  url = origin.origin + base
}
if (url) {
  const check = new URL(url)
  if (
    !['https:', 'http:'].includes(check.protocol) ||
    check.username ||
    check.password ||
    check.search ||
    check.hash ||
    !/^[A-Za-z0-9._~%/-]+$/.test(check.pathname)
  )
    throw Error('Use an actual HTTP(S) deployment URL')
  url = check.href.replace(/\/?$/, '/')
}
fs.cpSync('public', 'dist', { recursive: true })
copy('node_modules/@fontsource/noto-sans/files/noto-sans-latin-400-normal.woff2', 'noto.woff2')
copy('node_modules/@fontsource/fraunces/files/fraunces-latin-500-normal.woff2', 'display.woff2')
for (const m of ['atlas.jpg', 'harbor.jpg', 'rain.jpg', 'crossing.jpg', 'forecast.jpg', 'Kervalent-demo.mp4'])
  copy('media/' + m, m)
copy('LICENSE', 'LICENSE.txt')
const third = ['three', '@fontsource/fraunces', '@fontsource/noto-sans', 'katex']
put('notices.txt', third.map((id) => id + '\n' + read('node_modules/' + id + '/LICENSE')).join('\n\n'))
const sources = {}
for (const dir of ['src', 'tools', 'public', 'media', 'tests', 'docs', '.github']) {
  for (const name of fs.readdirSync(dir, { recursive: true })) {
    const p = dir + '/' + name
    if (fs.statSync(p).isFile()) sources[p] = fs.readFileSync(p)
  }
}
for (const p of [
  'tsconfig.json',
  '.prettierrc.json',
  'package.json',
  'package-lock.json',
  'LICENSE',
  '.gitignore',
  'CITATION.cff',
  ...fs.readdirSync('.').filter((p) => p.endsWith('.md')),
])
  sources[p] = fs.readFileSync(p)
put('Kervalent-source.zip', zipSync(sources, { level: 3 }))
const doc = (name) => {
  const source = read('docs/' + name + '.md')
    .replace(/^# .*\n/, '')
    .replace(
      /\]\((ENGINE|MATHEMATICS|DEVELOPMENT)\.md\)/g,
      (_, target) =>
        '](../' + { ENGINE: 'engine', MATHEMATICS: 'mathematics', DEVELOPMENT: 'developers' }[target] + '/)',
    )
    .replace(/\]\(\.\.\/media\//g, '](../')
  return marked.parse(
    source.replace(
      /\$\$([\s\S]*?)\$\$/g,
      (_, math) =>
        '\n<div class="math">' +
        katex.renderToString(math, { displayMode: true, output: 'mathml', throwOnError: true }) +
        '</div>\n',
    ),
  )
}
const pages = {
  '': [
    'Home',
    'Kervalent · A free 3D geography and civilization game',
    'Move islands to feed cities, shift trade and rewrite history in Kervalent, an open-source simulation game you can play offline.',
  ],
  play: [
    'Play',
    'Play Kervalent · Move the islands',
    'Start a Journey, configure a Sandbox, face rising storms in Survival or try the UTC Daily World in this 3D browser game.',
  ],
  about: [
    'About',
    'The idea behind Kervalent',
    'What happens when an entire island can move, but every decision about production and trade belongs to the people who live there?',
    `<h2>One decision above the tide</h2><p>A port with grain to spare and a mining village with empty stores are separated by a few lengths of sea. In Kervalent, you move the coast. Bringing the islands together opens a lane, but prices, stock and the queue at the quay decide what actually moves.</p><p>The game began with a constraint. The player can change geography in five ways. Everything below that level, from a mill’s demand for grain to a family’s choice of a new home, belongs to the simulation.</p><h2>Two histories of one place</h2><p>Try opening a route and anchoring the shore. After ten weeks, branch back to the crossing and leave it free to move. Compare the amount landed and the people living there. A fixed harbor can be dependable and slower at the same time.</p><p>This is fictional geography. The towns and their residents exist only in your browser. There is no account or central leaderboard.</p>`,
  ],
  guide: [
    'Guide',
    'How to play Kervalent',
    'Build your first bridge, understand supply lines and steer the archipelago with a mouse, touch or keyboard.',
    doc('PLAYER'),
  ],
  features: [
    'Features',
    'Four ways to shape an archipelago',
    'Choose a focused crossing, a long survival run, a custom simulation or a date-based world. Carry the result to another browser as a replay.',
    `<h2>A map that moves</h2><p>Thirty degrees can change how two ports face one another. A single anchor can stabilize a gap or reduce its capacity. Eight kinds of coast give fields, mines, fisheries and workshops different advantages.</p><img src="../rain.jpg" loading="lazy" width="1152" height="720" alt="Rain over a crowded island network at week seventeen"><h2>Life below the map</h2><p>Each ward has three age bands, sixteen stores and twelve kinds of productive capital. Families respond to wages, amenities, homes and risk. Cargo manifests record actual commitments. Inspect them in the Trade view.</p><h2>Try a different history</h2><p>Forecast the next decision or revisit a past one. The first compares uncertain futures. The second lets you continue a different history while retaining the original in your saves.</p><img src="../forecast.jpg" width="1152" height="720" loading="lazy" alt="Paired estimates before cutting a bridge at Cairn">`,
  ],
  engine: [
    'Engine',
    'Inside the simulation engine',
    'Follow an order through the economy, from a scarce resource to a booked route and a delivery that changes the next week’s decisions.',
    doc('ENGINE'),
  ],
  mathematics: [
    'Mathematics',
    'Mathematics of a moving archipelago',
    'Discrete mechanics, finite-volume weather transport, network spectra and inventory accounting in the Kervalent engine.',
    doc('MATHEMATICS'),
  ],
  developers: [
    'Developers',
    'Build and extend Kervalent',
    'Run the strict TypeScript project locally, locate the simulation kernels and design a reproducible scenario for a static deployment.',
    doc('DEVELOPMENT'),
  ],
  scenarios: [
    'Scenarios',
    'Twelve journeys by sea',
    'A field guide to the objectives, routes and trade-offs in every Journey scenario. Pick any chapter from the main menu.',
    missions
      .map(
        ([title, task, hint, n, , weeks], i) =>
          '<h2>' +
          String(i + 1).padStart(2, '0') +
          ' · ' +
          title +
          '</h2><p><b>' +
          task +
          '</b> ' +
          hint +
          '</p><p>' +
          n +
          ' islands · ' +
          (weeks === 1 ? 'Checked each week' : weeks + ' consecutive qualifying weeks') +
          '</p>',
      )
      .join(''),
  ],
  changelog: [
    'Changelog',
    'Development log',
    'Follow the changes to cargo accounting, rendering, audio, forecasting and the prerelease verification suite.',
    doc('CHANGELOG'),
  ],
  faq: [
    'FAQ',
    'Questions from the quay',
    'Find missing cargo, recover a world, troubleshoot the renderer and understand where daily records live.',
    `<h2>Why is a bridge carrying nothing?</h2><p>A connection is permission to trade. If both shores have enough of a good, or the importer cannot afford it after freight, the route stays quiet. Compare stock, price and incoming cargo in the two registers.</p><h2>Why does a ship keep moving after I cut a link?</h2><p>A booked journey retains its agreed route and duration. The cut prevents new bookings on the bridge. A shorter sea route can survive the cut if the islands stay near each other.</p><h2>What if I cannot drag an island?</h2><p>Check the anchor, neighboring coasts and bridge tension. Release a fixed shore or cut its span, then try a shorter move. Use the compass if the camera has wandered.</p><h2>Does it work without internet?</h2><p>Yes. Download the standalone HTML file and open it in a WebGL 2 browser. A graphics error screen means the browser could not create the required context. Check hardware acceleration. Audio starts after a user gesture.</p><h2>Do saves travel between devices?</h2><p>Browser storage is local. Export the whole timeline or just the seed in Saved worlds. Import that JSON file in a matching game version. Daily records remain on the device.</p>`,
  ],
  download: [
    'Download',
    'Take Kervalent offline',
    'One self-contained HTML file includes the game, 3D renderer, fonts and instruments. You can also inspect and build the complete source.',
    `<p><a class="cta" href="../Kervalent.html" download>Download the offline game</a></p><p>Open the file directly in a WebGL 2 browser. If the download opens in a tab, save the original file. Use a desktop or tablet for easier map controls.</p><h2>Source and media</h2><p><a href="../Kervalent-source.zip" download>Full source archive</a> · <a href="../Kervalent-demo.mp4" download>Gameplay film</a></p><p>Build ${VERSION}. This prerelease uses browser storage. Export a world before relocating the game file. Source builds require Node.js 24.</p>`,
  ],
  license: [
    'Licensing',
    'Open source and credits',
    'Read about the original assets, licensed dependencies and reuse terms for this browser-native simulation.',
    `<p>Original contributions to Kervalent are dedicated under <a href="../LICENSE.txt">CC0 1.0 Universal</a> to the extent legally applicable. Third-party material retains its own terms.</p><h2>How the islands are made</h2><p>Terrain, villages, vessels and vegetation are assembled from locally generated geometry. The sea uses an original shader. Music and effects are synthesized in the game. The screenshots and film come from the running application.</p><p>Three.js supplies WebGL rendering under MIT. Noto Sans and Fraunces use the SIL Open Font License. KaTeX generates static MathML during the build. See the <a href="../notices.txt">dependency notices</a> and the provenance register in the source archive.</p>`,
  ],
  404: [
    'Missing',
    'This shore is outside the atlas',
    'The requested page does not exist. Return to the homepage or resume the first Journey.',
    '',
  ],
}
function meta(key, prefix) {
  const [label, title, desc] = pages[key],
    absolute = url && url + (key ? key + '/' : '')
  const author = {
    '@type': 'Person',
    name: 'richie-rich90454',
    url: 'https://github.com/richie-rich90454',
  }
  const game = {
    '@type': ['VideoGame', 'SoftwareApplication'],
    name: 'Kervalent',
    applicationCategory: 'GameApplication',
    gamePlatform: 'Web browser',
    operatingSystem: 'WebGL 2 browser',
    softwareVersion: VERSION,
    isAccessibleForFree: true,
    genre: ['Simulation', 'Strategy'],
    description: pages[''][2],
    author,
    ...(url ? { url: url + 'play/', image: url + 'harbor.jpg' } : {}),
  }
  const graph =
    key === 'play'
      ? [game]
      : key === ''
        ? [
            { '@type': 'WebSite', name: 'Kervalent', author, ...(url ? { url } : {}) },
            game,
            ...(url
              ? [
                  {
                    '@type': 'VideoObject',
                    name: 'Kervalent gameplay',
                    description: 'Move Solmere, bind Cairn, forecast a cut and branch to a previous week.',
                    contentUrl: url + 'Kervalent-demo.mp4',
                    thumbnailUrl: url + 'crossing.jpg',
                    duration: 'PT34S',
                  },
                ]
              : []),
          ]
        : [{ '@type': 'WebPage', name: title, description: desc, author, ...(url ? { url: absolute } : {}) }]
  if (key && key !== '404' && url)
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Kervalent', item: url },
        { '@type': 'ListItem', position: 2, name: label, item: absolute },
      ],
    })
  return `<title>${title}</title><meta name="description" content="${desc}"><meta name="author" content="richie-rich90454"><meta name="theme-color" content="#10333b"><link rel="icon" type="image/svg+xml" href="${prefix}mark.svg"><meta property="og:site_name" content="Kervalent"><meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${desc}">${key === '404' ? '<meta name="robots" content="noindex">' : url ? `<link rel="canonical" href="${absolute}"><meta property="og:url" content="${absolute}"><meta property="og:image" content="${url}harbor.jpg"><meta name="twitter:image" content="${url}harbor.jpg"><meta property="og:image:alt" content="Two miniature shores connected by a timber bridge above blue water">` : ''}<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>`
}
const cover =
  `<section class="cover"><div><div><div class="overline">A civilization simulation</div><h1>Kervalent</h1><h2>Shape geography.<br>Alter civilization.<br>Rewrite history.</h2><p>Drag a farming island toward a hungry port. Watch grain ships cross the gap, then decide whether to bind the two shores.</p><div class="actions"><a class="cta" href="play/">Play now &nbsp; →</a><a href="guide/">Read the field guide</a></div></div><img fetchpriority="high" width="1440" height="900" src="harbor.jpg" srcset="harbor-640.webp 640w, harbor-1080.webp 1080w, harbor-1440.webp 1440w" sizes="(max-width:860px) 90vw, 52vw" alt="A farming island bridged to a mountain port, with two sailboats heading out to sea"></div></section><section class="spread"><video controls playsinline preload="none" poster="crossing.jpg" width="1152" height="720" aria-label="Thirty-four seconds of gameplay"><source src="Kervalent-demo.mp4" type="video/mp4"><track kind="captions" src="demo.vtt" srclang="en" label="English"></video><div><div class="overline">The grain crossing</div><h2>Can you feed Cairn?</h2><p>Bring a farming island close enough to trade. Bind the shores against the tide, then watch the first cargo land. If the port falls short, rewind a week and try another arrangement.</p><a href="scenarios/">Explore the twelve journeys →</a></div></section><section class="spread"><div><div class="overline">Under the surface</div><h2>Every cargo has a destination.</h2><p>Shifting currents pull the islands apart. A storm closes a route. A mill has grain on order but none in storage. Follow the shortage through the books, or change the map and see what happens.</p><a href="engine/">Follow a shipment →</a></div><img loading="lazy" src="rain.jpg" alt="A developed archipelago in the rain, with the supply and weather indicators visible" width="1152" height="720"></section>`.replace(
    'Commuting currents',
    'Shifting currents',
  )
const live = Object.keys(pages).filter((k) => k !== '404')
for (const [key, [label, title, desc, body]] of Object.entries(pages)) {
  const prefix = key === '404' ? (url ? new URL(url).pathname : base) : key ? '../' : './'
  if (key === 'play') {
    put(
      'play/index.html',
      read('dist/Kervalent.html')
        .replace(/<title>.*?<meta name="description" content="[^"]*">/, meta(key, prefix))
        .replace('<body>', '<body><nav><a href="../">Kervalent</a> / <a href="../guide/">Guide</a></nav>'),
    )
    continue
  }
  const logo = `<a class="logo" href="${prefix}"><img src="${prefix}mark.svg" alt="" width="38" height="38">Kervalent</a>`
  const links = (keys) => keys.map((k) => '<a href="' + prefix + k + '/">' + pages[k][0] + '</a>').join('')
  const main = key
    ? `<article><nav aria-label="Breadcrumb"><a href="${prefix}">Kervalent</a> / ${label}</nav><div class="overline">Field atlas &nbsp; / &nbsp; ${label}</div><h1>${title}</h1><p class="intro">${desc}</p>${body}</article>`
    : cover
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${meta(key, prefix)}<link rel="preload" as="font" crossorigin type="font/woff2" href="${prefix}display.woff2"><link rel="stylesheet" href="${prefix}style.css"></head><body><header><div>${logo}<nav aria-label="Main">${links(['guide', 'scenarios', 'engine', 'download'])}<a class="cta" href="${prefix}play/">Play</a></nav></div></header><main>${main}</main><footer><div>${logo}<nav class="links" aria-label="Explore">${links(live.filter(Boolean))}</nav><p>Independent browser simulation · Prerelease ${VERSION} · No account or telemetry</p></div></footer></body></html>`
  if (key && key !== '404') fs.mkdirSync('dist/' + key, { recursive: true })
  put(key === '404' ? '404.html' : (key ? key + '/' : '') + 'index.html', html)
}
put('robots.txt', 'User-agent: *\nAllow: /\n' + (url ? 'Sitemap: ' + url + 'sitemap.xml\n' : ''))
if (url)
  put(
    'sitemap.xml',
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      live.map((key) => '<url><loc>' + url + (key ? key + '/' : '') + '</loc></url>').join('\n') +
      '</urlset>',
  )
else fs.rmSync('dist/sitemap.xml', { force: true })
put('.nojekyll', '')
for (const p of fs.readdirSync('dist', { recursive: true }))
  if (/\.(html|css|svg)$/.test(p)) put(p + '.gz', gzipSync(fs.readFileSync('dist/' + p), { level: 9 }))
console.log(live.length + ' primary pages, ' + (url ? 'configured base' : 'portable base'))
