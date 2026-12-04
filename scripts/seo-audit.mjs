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
  const relativePath = filePath.slice(rootDir.length + 1).replaceAll('\\', '/')
  const title = html.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim() ?? ''
  const description = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1]?.trim() ?? ''
  const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1]?.trim() ?? ''
  const robots = html.match(/<meta\s+name="robots"\s+content="([^"]+)"/i)?.[1]?.trim() ?? ''
  const ogTitle = html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i)?.[1]?.trim() ?? ''
  const ogDescription = html.match(/<meta\s+property="og:description"\s+content="([^"]+)"/i)?.[1]?.trim() ?? ''
  const ogImage = html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/i)?.[1]?.trim() ?? ''
  const twitterCard = html.match(/<meta\s+name="twitter:card"\s+content="([^"]+)"/i)?.[1]?.trim() ?? ''
  const appSource = relativePath === 'index.html' && existsSync(resolve(rootDir, 'src', 'App.jsx'))
    ? readFileSync(resolve(rootDir, 'src', 'App.jsx'), 'utf8')
    : ''
  const h1Count = (html.match(/<h1\b/gi) ?? []).length + (appSource.match(/<h1\b/gi) ?? []).length
  const schemaBlocks = [...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)]

  if (!title || title.length > 80) failures.push(`${relativePath}: title is missing or longer than 80 characters`)
  if (!description || description.length < 50 || description.length > 170) failures.push(`${relativePath}: description should be 50-170 characters`)
  if (!canonical || !canonical.startsWith('https://creativecodehub.onrender.com/')) failures.push(`${relativePath}: canonical is missing or points to the wrong host`)
  if (!robots.includes('index') || !robots.includes('follow')) failures.push(`${relativePath}: robots should allow indexing and following`)
  if (!ogTitle || !ogDescription || !ogImage) failures.push(`${relativePath}: Open Graph title, description and image are required`)
  if (twitterCard !== 'summary_large_image') failures.push(`${relativePath}: twitter card should be summary_large_image`)
  if (h1Count !== 1) failures.push(`${relativePath}: expected exactly one h1, found ${h1Count}`)

  for (const schemaMatch of schemaBlocks) {
    try {
      JSON.parse(schemaMatch[1])
    } catch {
      failures.push(`${relativePath}: invalid JSON-LD block`)
    }
  }
}

if (!existsSync(resolve(rootDir, 'public', 'robots.txt'))) failures.push('public/robots.txt is missing')
if (!existsSync(resolve(rootDir, 'public', 'sitemap.xml'))) failures.push('public/sitemap.xml is missing')

if (failures.length) {
  console.error(`SEO audit failed with ${failures.length} issue(s):`)
  failures.forEach((failure) => console.error(`- ${failure}`))
  process.exit(1)
}

console.log(`SEO audit passed for ${pageFiles.length} HTML pages.`)
