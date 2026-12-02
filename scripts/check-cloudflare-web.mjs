import { readdir, stat, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

// Only inspect a prepared build. This command never creates cloud resources.
const root = fileURLToPath(new URL('../apps/web/dist/', import.meta.url))
let count = 0
let bytes = 0
const oversized = []
async function inspect(directory) {
  for (const item of await readdir(directory, { withFileTypes: true })) {
    const path = `${directory}/${item.name}`
    if (item.isDirectory()) await inspect(path)
    else if (item.isFile()) {
      const info = await stat(path)
      count += 1
      bytes += info.size
      if (info.size > 25 * 1024 * 1024) oversized.push(path.slice(root.length))
    } else throw new Error('Unexpected non-file asset; refusing to validate deployment.')
  }
}
try {
  await readFile(`${root}/index.html`, 'utf8')
  await inspect(root)
  if (count > 20_000 || oversized.length) throw new Error(`Build exceeds Free static asset limits: files=${count}, oversized=${oversized.join(', ')}`)
  console.log(`Static asset check passed: ${count} files, ${(bytes / 1024 / 1024).toFixed(1)} MiB total; no file over 25 MiB.`)
  console.log('This is not a deployment. A reachable HTTPS API and allowed CORS origin are still required.')
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
