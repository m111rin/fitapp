import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/** Writes the list of all built files into the service worker, so the whole app is available offline. */
function precache(): Plugin {
  return {
    name: 'precache',
    apply: 'build',
    async writeBundle({ dir = 'dist' }) {
      const entries = await readdir(dir, { recursive: true, withFileTypes: true });
      const files = entries
        .filter((e) => e.isFile())
        .map((e) => join(e.parentPath, e.name).slice(join(dir).length).replaceAll('\\', '/'))
        .filter((f) => f !== '/sw.js')
        .sort();
      const hash = createHash('sha256');
      for (const f of files) hash.update(f).update(await readFile(join(dir, f)));
      const worker = join(dir, 'sw.js');
      const code = await readFile(worker, 'utf8');
      const list = JSON.stringify(files.map((f) => (f === '/index.html' ? '/' : f)));
      const filled = code
        .replace(/(["'`])__FILES__\1/, () => list)
        .replace('__VERSION__', () => hash.digest('hex').slice(0, 12));
      if (filled === code || /__(FILES|VERSION)__/.test(filled)) throw new Error('Placeholders in sw.js not found');
      await writeFile(worker, filled);
    },
  };
}

export default defineConfig({
  plugins: [precache()],
  build: {
    target: ['es2022', 'safari17.5'],
    rollupOptions: {
      input: { main: 'index.html', sw: 'src/sw.ts' },
      output: { entryFileNames: (c) => (c.name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js') },
    },
  },
});
