import fs from 'node:fs'

const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'))
const entries = Object.entries(lock.packages)
  .filter(([path, pkg]) => path.startsWith('node_modules/') && pkg.resolved)
  .map(([path, pkg]) => ({
    module: path,
    version: pkg.version,
    license: pkg.license || 'Unknown',
    source: pkg.resolved,
    ...(pkg.integrity ? { integrity: pkg.integrity } : {}),
    development: Boolean(pkg.dev),
  }))
  .sort((a, b) => (a.module < b.module ? -1 : a.module > b.module ? 1 : 0))

fs.writeFileSync('docs/dependencies.json', JSON.stringify(entries, null, 2) + '\n')
console.log('Recorded', entries.length, 'locked packages in docs/dependencies.json')
