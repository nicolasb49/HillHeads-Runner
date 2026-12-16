import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { build } from 'vite'

// A double-clickable edition for file://, alongside the normal cacheable web build.
const { output } = await build({
  configFile: false,
  build: {
    write: false,
    modulePreload: false,
    assetsInlineLimit: 100_000,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})
const file = (suffix) => {
  const part = output.find((entry) => entry.fileName.endsWith(suffix))
  if (!part) throw new Error('Missing build output for ' + suffix)
  return part.type === 'chunk' ? part.code : part.source
}
const licenses = await Promise.all(
  ['phaser/LICENSE.md', '@fontsource-variable/manrope/LICENSE', '@fontsource-variable/fraunces/LICENSE'].map(
    (path) => readFile('node_modules/' + path, 'utf8'),
  ),
)
const icon = await readFile('public/icon.svg', 'base64')
const html = file('index.html')
  .replace(/<div class="modes"[^>]*>[\s\S]*?<\/div>/, '')
  .replace('</body>', () => '<!--\n' + licenses.join('\n') + '\n-->\n</body>')
  .replace('/icon.svg', 'data:image/svg+xml;base64,' + icon)
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + file('.css') + '</style>')
  .replace(
    /<script type="module"[^>]*><\/script>/,
    () => '<script type="module">' + file('.js').replaceAll('</script', '<\\/script') + '</script>',
  )

await mkdir('dist', { recursive: true })
await writeFile('dist/HillHeads.html', html)
