import { readFileSync } from 'fs'
import path from 'path'

// TypeScript 7 has no JS API for parsing tsconfig files, so this reads the file
// as plain JSON: keep tsconfig.base.json free of comments and trailing commas.
const tsconfigPath = path.resolve(import.meta.dirname, '../../tsconfig.base.json')

export const tsconfigBaseAliases = (): Record<string, string> => {
  const tsconfig = JSON.parse(readFileSync(tsconfigPath, 'utf8'))
  const paths: Record<string, string[]> = tsconfig.compilerOptions.paths
  // Without baseUrl, paths resolve relative to the tsconfig that declares them
  const root = path.dirname(tsconfigPath)
  const aliases: Record<string, string> = {}

  for (const [name, [target]] of Object.entries(paths)) {
    if (name.endsWith('/*')) {
      aliases[name.slice(0, -1)] = `${path.resolve(root, target.slice(0, -1))}/`
      continue
    }

    aliases[name] = path.resolve(root, target)
  }

  return aliases
}
