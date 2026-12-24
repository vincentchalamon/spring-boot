import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss(), serviceWorker()],
  test: { include: ['src/**/*.test.ts'] },
})

/** Écrit `dist/sw.js` avec la liste des fichiers de l'application, sans les données de démonstration. */
function serviceWorker(): Plugin {
  let dist: string

  return {
    name: 'service-worker',
    apply: 'build',
    configResolved(config) {
      dist = join(config.root, config.build.outDir)
    },
    closeBundle() {
      const names = readdirSync(dist, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name).slice(dist.length))
        .filter((name) => !name.startsWith('/demo/') && name !== '/sw.js')
      const hash = createHash('sha256')
      for (const name of names) hash.update(name).update(readFileSync(join(dist, name)))
      const files = names.map((name) => (name === '/index.html' ? '/' : name))
      const constants = `const VERSION = '${hash.digest('hex').slice(0, 12)}'\nconst FILES = ${JSON.stringify(files)}\n`
      writeFileSync(join(dist, 'sw.js'), constants + readFileSync('src/sw.js', 'utf8'))
    },
  }
}
