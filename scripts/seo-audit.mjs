import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'

const rootDir = process.cwd()
const pageFiles = [resolve(rootDir, 'index.html')]

for (const entry of readdirSync(rootDir)) {
  const entryPath = resolve(rootDir, entry)
  if (!statSync(entryPath).isDirectory() || ['.git', 'dist', 'node_modules', 'public', 'scripts', 'src'].includes(entry)) continue
  const pagePath = resolve(entryPath, 'index.html')
  if (existsSync(pagePath)) pageFiles.push(pagePath)
}

const failures = []

for (const filePath of pageFiles) {
  const html = readFileSync(filePath, 'utf8')
  const relativePath = filePath.slice(rootDir.length + 1)
  const title = html.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim() ?? ''
  const description = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1]?.trim() ?? ''
  const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1]?.trim() ?? ''
  const h1Count = (html.match(/<h1\b/gi) ?? []).length
  const schemaBlocks = [...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)]

  if (!title || title.length > 80) failures.push(`${relativePath}: title is missing or longer than 80 characters`)
  if (!description || description.length < 50 || description.length > 170) failures.push(`${relativePath}: description should be 50-170 characters`)
  if (!canonical || !canonical.startsWith('https://creativecodehub.onrender.com/')) failures.push(`${relativePath}: canonical is missing or points to the wrong host`)
  if (!relativePath.endsWith('index.html') || relativePath.includes('\\')) {
    if (h1Count !== 1) failures.push(`${relativePath}: expected exactly one h1, found ${h1Count}`)
  }

  for (const schemaMatch of schemaBlocks) {
    try {
      JSON.parse(schemaMatch[1])
    } catch {
      failures.push(`${relativePath}: invalid JSON-LD block`)
    }
  }
}

if (failures.length) {
  console.error(`SEO audit failed with ${failures.length} issue(s):`)
  failures.forEach((failure) => console.error(`- ${failure}`))
  process.exit(1)
}

console.log(`SEO audit passed for ${pageFiles.length} HTML pages.`)
