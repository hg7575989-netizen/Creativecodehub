import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = fileURLToPath(new URL('..', import.meta.url))
const publicDir = resolve(rootDir, 'public')
const baseUrl = 'https://creativecodehub.co.in'
const ignoredDirs = new Set(['.git', 'dist', 'node_modules', 'public', 'scripts', 'src'])
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Calcutta' }).format(new Date())

// Publishing unrelated assets must not change every page's lastmod. Update
// the checked-in sitemap date with significant content changes to that URL.
const sitemapPath = resolve(publicDir, 'sitemap.xml')
const previous = existsSync(sitemapPath) ? readFileSync(sitemapPath, 'utf8') : ''
const dates = new Map()
for (const [entry] of previous.matchAll(/<url>[\s\S]*?<\/url>/g)) {
  const loc = entry.match(/<loc>([^<]+)<\/loc>/)?.[1]
  const date = entry.match(/<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/)?.[1]
  if (loc && date && date <= today) dates.set(loc, date)
}

const pageDirs = readdirSync(rootDir)
  .filter((entry) => {
    if (ignoredDirs.has(entry)) return false
    const dirPath = resolve(rootDir, entry)
    return statSync(dirPath).isDirectory() && existsSync(resolve(dirPath, 'index.html'))
  })
  .sort((left, right) => left.localeCompare(right))

// Include locally hosted concept art only while the service page references it.
function imageTags(dir) {
  if (!dir) return ''
  const html = readFileSync(resolve(rootDir, dir, 'index.html'), 'utf8')
  const files = new Set()
  for (const [, name] of html.matchAll(/<img\b[^>]*?\ssrc\s*=\s*["']\/([a-z0-9_-]+-concept\.webp)["']/gi)) {
    if (existsSync(resolve(publicDir, name))) files.add(name)
  }
  return [...files].map(name =>
    '\n    <image:image><image:loc>' + baseUrl + '/' + name + '</image:loc></image:image>'
  ).join('')
}

const urls = [
  {
    loc: `${baseUrl}/`,
    priority: '1.0',
  },
  // Vite copies the privacy page from public instead of the service directories.
  ...(existsSync(resolve(publicDir, 'privacy-policy/index.html')) && !pageDirs.includes('privacy-policy')
    ? [{ loc: baseUrl + '/privacy-policy/', priority: '0.3' }]
    : []),
  ...pageDirs.map((dir) => ({
    dir,
    loc: `${baseUrl}/${dir}/`,
    priority: '0.9',
  })),
]

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls
  .map(
    (url) => `  <url>
    <loc>${url.loc}</loc>${dates.has(url.loc) ? '\n    <lastmod>' + dates.get(url.loc) + '</lastmod>' : ''}
    <changefreq>weekly</changefreq>
    <priority>${url.priority}</priority>${imageTags(url.dir)}
  </url>`,
  )
  .join('\n')}
</urlset>
`

mkdirSync(publicDir, { recursive: true })
writeFileSync(sitemapPath, sitemap, 'utf8')
console.log(`Generated sitemap with ${urls.length} URLs on ${today}.`)
