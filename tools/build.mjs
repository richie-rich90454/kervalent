import { build } from 'esbuild'
import fs from 'node:fs'
const read = (p) => fs.readFileSync(p, 'utf8'),
  print = (p, s) => fs.writeFileSync(p, s)
fs.mkdirSync('dist/play', { recursive: true })
const worker = await build({
  entryPoints: ['src/outlook.ts'],
  bundle: true,
  minify: true,
  write: false,
  target: 'es2022',
  format: 'iife',
})
const bundle = await build({
  define: { WORKER: JSON.stringify(worker.outputFiles[0].text) },
  entryPoints: ['src/main.ts'],
  bundle: true,
  minify: true,
  write: false,
  target: 'es2022',
  format: 'iife',
  legalComments: 'none',
})
let css = ''
for (const [f, family, num] of [
  ['noto-sans', 'Noto Sans', 400],
  ['noto-sans', 'Noto Sans', 600],
  ['fraunces', 'Fraunces', 500],
]) {
  const data = fs.readFileSync(
    'node_modules/@fontsource/' + f + '/files/' + f + '-latin-' + num + '-normal.woff2',
  )
  css +=
    '@font-face{font-family:"' +
    family +
    '";font-weight:' +
    num +
    ';font-display:swap;src:url(data:font/woff2;base64,' +
    data.toString('base64') +
    ') format("woff2")}'
}
const legal = ['three/LICENSE', '@fontsource/noto-sans/LICENSE', '@fontsource/fraunces/LICENSE']
  .map((p) => p + '\n' + read('node_modules/' + p))
  .join('\n')
const html =
  '<!doctype html><html lang="en"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Play Kervalent · Shape geography. Alter civilization. Rewrite history.</title><meta name="description" content="Move islands, build bridges and change a civilization in this free 3D geography simulation. Play Kervalent offline or in your browser."><meta name="author" content="richie-rich90454"><style>' +
  css +
  read('src/base.css') +
  '</style><body><h1>Play Kervalent</h1><p>Move islands to create trade routes. This simulation uses JavaScript and WebGL 2.</p><script>' +
  bundle.outputFiles[0].text.replaceAll('</script', '<\\/script') +
  '</script><!--' +
  legal.replaceAll('--', '- -') +
  '--></body></html>'
print('dist/play/index.html', html)
print('dist/Kervalent.html', html)
if (fs.existsSync('tools/site.mjs')) await import('./site.mjs')
