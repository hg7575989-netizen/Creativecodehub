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

const pageData = {}

for (const filePath of pageFiles) {
  const relativePath = filePath.slice(rootDir.length + 1).replaceAll('\\', '/')
  const html = readFileSync(filePath, 'utf8')
  const titleMatch = html.match(/<title>([^<]+)<\/title>/i)
  const title = titleMatch ? titleMatch[1].trim() : ''
  const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)
  const desc = descMatch ? descMatch[1].trim() : ''
  const canonicalMatch = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)
  const canonical = canonicalMatch ? canonicalMatch[1].trim() : ''
  const ogTitleMatch = html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i)
  const ogTitle = ogTitleMatch ? ogTitleMatch[1].trim() : ''
  const ogDescMatch = html.match(/<meta\s+property="og:description"\s+content="([^"]+)"/i)
  const ogDesc = ogDescMatch ? ogDescMatch[1].trim() : ''

  pageData[relativePath] = {
    filePath: relativePath,
    title,
    desc,
    canonical,
    ogTitle,
    ogDesc,
    h1Count: (html.match(/<h1\b/gi) || []).length,
    schemaBlocks: [...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)]
  }
}

const issues = []

for (const [filePath, data] of Object.entries(pageData)) {
  if (!data.title || data.title.length > 60) {
    issues.push(`${filePath}: title "${data.title}" is ${data.title.length > 60 ? 'too long' : 'missing'} (max 60 chars)`)
  }
  if (!data.desc || data.desc.length < 145 || data.desc.length > 160) {
    issues.push(`${filePath}: description "${data.desc}" is ${data.desc.length < 145 ? 'too short' : 'too long'} (145-160 chars recommended)`)
  }
  if (!data.canonical || !data.canonical.startsWith('https://creativecodehub.co.in/')) {
    issues.push(`${filePath}: canonical is missing or points to wrong host`)
  }
  if (data.h1Count !== 1) {
    issues.push(`${filePath}: expected exactly one h1, found ${data.h1Count}`)
  }
}

if (issues.length) {
  console.error(`SEO fixes needed for ${issues.length} issues:`)
  issues.forEach(issue => console.error(`- ${issue}`))
  process.exit(1)
} else {
  console.log('SEO audit passed - no fixes needed')
  process.exit(0)
}