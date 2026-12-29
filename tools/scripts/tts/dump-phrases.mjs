// Emit every Chinese text the app plays from a pre-warmed cache, as one JSON
// array of strings: the phrases page, then the menu module (each term's audio
// text plus the fragments spoken orders are built from). This is the single
// source of truth consumed by the warm/restore tooling, so the cache always
// tracks exactly what the UI plays.
//
// Run with the repo's tsx (it imports .ts modules):
//   ./node_modules/.bin/tsx tools/scripts/tts/dump-phrases.mjs
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const learnChinese = resolve(repoRoot, 'web/learn-chinese/src')

const { allPhraseSections } = await import(
  resolve(learnChinese, 'util/phrases/phrases.ts')
)
const { dumplingMenu } = await import(
  resolve(learnChinese, 'util/menus/dumpling-menu.ts')
)
const { menuAudioTexts } = await import(resolve(learnChinese, 'util/menus/menu-audio.ts'))

const texts = [
  ...allPhraseSections.flatMap((section) => section.phrases.map((p) => p.audio ?? p.zh)),
  ...menuAudioTexts(dumplingMenu),
]

const out = []
const seen = new Set()
for (const text of texts) {
  const zh = (text ?? '').trim()
  if (zh && !seen.has(zh)) {
    seen.add(zh)
    out.push(zh)
  }
}

process.stdout.write(JSON.stringify(out))
