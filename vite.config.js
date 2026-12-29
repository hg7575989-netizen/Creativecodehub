import { existsSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
const rootDir = fileURLToPath(new URL('.', import.meta.url))
const ignoredDirs = new Set(['.git', 'dist', 'node_modules', 'public', 'src'])

const htmlEntries = Object.fromEntries([
  ['main', resolve(rootDir, 'index.html')],
  ...readdirSync(rootDir)
    .filter((entry) => {
      if (ignoredDirs.has(entry)) return false
      const dirPath = resolve(rootDir, entry)
      return statSync(dirPath).isDirectory() && existsSync(resolve(dirPath, 'index.html'))
    })
    .map((entry) => [entry, resolve(rootDir, entry, 'index.html')]),
])

// Normalize recurring, verifiable SEO markup problems at build time without changing URLs.
function normalizeSeoHtml(html, hasPublicImage) {
  const brandImage = 'https://creativecodehub.co.in/creative-code-hub-branding.webp'
  const attr = (tag, name) => tag.match(new RegExp('\\b' + name + '\\s*=\\s*"([^"]*)"', 'i'))?.[1]
  let notes = []
  let cleaned = html.replace(/<head\b[^>]*>([\s\S]*?)<\/head>/i, (full, originalHead) => {
    const dedupedHead = originalHead.replace(/\/>[ \t]+\/>/g, '/>')
    if (dedupedHead !== originalHead) notes.push('removed duplicate tag closers')
    let head = dedupedHead.replace(/<(meta|link)\b([^<>]*?)(?=\s*<)/gi, (tag, name, attributes) => {
      notes.push('closed malformed ' + name + ' tag')
      return '<' + name + attributes.trimEnd().replace(/\/$/, '').trimEnd() + ' />\n    '
    })
    const charset = head.match(/<meta\s+charset\s*=\s*"[^"]+"\s*\/?>/i)?.[0]
    if (charset) head = '\n    ' + charset + head.replace(charset, '')
    else head = '\n    <meta charset="UTF-8" />' + head
    head = head.replace(/<meta\b[^>]*\bname="keywords"[^>]*>\s*/gi, '')
    const canonical = head.match(/<link\b[^>]*\brel="canonical"[^>]*>/i)?.[0]
    const canonicalHref = canonical && attr(canonical, 'href')
    if (canonicalHref && /<html\b[^>]*\blang="en(?:-IN)?"/i.test(html)) {
      head = head.replace(/<link\b[^>]*\bhreflang="hi(?:-IN)?"[^>]*>/gi, tag => attr(tag, 'href') === canonicalHref ? '' : tag)
    }
    const metas = Array.from(head.matchAll(/<meta\b[^>]*>/gi), m => m[0]);
    const imageTags = metas.filter(tag => ['og:image', 'twitter:image'].includes(attr(tag, 'property') || attr(tag, 'name')))
    const broken = imageTags.some(tag => {
      const url = attr(tag, 'content')
      return url && url.startsWith('https://creativecodehub.co.in/') && !hasPublicImage(url)
    })
    if (broken) {
      const replaced = new Set(['og:image','twitter:image','og:image:width','og:image:height','og:image:alt','twitter:image:alt'])
      head = head.replace(/<meta\b[^>]*>/gi, tag => replaced.has(attr(tag, 'property') || attr(tag, 'name')) ? '' : tag)
      head += '\n    <meta property="og:image" content="'+brandImage+'" />\n    <meta property="og:image:width" content="900" />\n    <meta property="og:image:height" content="450" />\n    <meta property="og:image:alt" content="Creative Code Hub brand artwork" />\n    <meta name="twitter:image" content="'+brandImage+'" />\n    <meta name="twitter:image:alt" content="Creative Code Hub brand artwork" />\n  '
      notes.push('replaced missing social preview image with existing brand image')
    }
    return '<head>' + head + '</head>'
  })
  const service = !/<script\b[^>]*\bsrc="\/src\/main\.jsx"/i.test(cleaned)
  if (service) {
    const ids = new Set(Array.from(cleaned.matchAll(/\bid="([^"]+)"/gi), m => m[1]))
    if (!ids.has('contact') && /href="#contact"/.test(cleaned)) {
      const cta = cleaned.match(/<section\b[^>]*\bclass="[^"]*\bcta-banner\b[^"]*"[^>]*>/i)?.[0]
      if (cta && !/\bid=/.test(cta)) {
        cleaned = cleaned.replace(cta, cta.replace(/>$/, ' id="contact">'))
        ids.add('contact'); notes.push('restored contact target')
      }
    }
    cleaned = cleaned.replace(/<footer\b[\s\S]*?<\/footer>/gi, footer => footer.replace(/href="#(home|services|work|process|about|contact)"/gi, (match, id) => ids.has(id) ? match : 'href="/#'+id+'"'))
  }
  return { html: cleaned, notes }
}

function hasPublicImage(url) {
  try {
    const parsed = new URL(url)
    if (parsed.origin !== 'https://creativecodehub.co.in') return true
    return existsSync(resolve(rootDir, 'public', decodeURIComponent(parsed.pathname).replace(/^\/+/, '')))
  } catch {
    return false
  }
}

const seoMarkupPlugin = {
  name: 'creative-code-hub-seo-markup',
  transformIndexHtml: {
    order: 'pre',
    handler(html, context) {
      const result = normalizeSeoHtml(html, hasPublicImage)
      if (result.notes.length) console.info('[seo] ' + context.path + ': ' + [...new Set(result.notes)].join('; '))
      return result.html
    },
  },
}

export default defineConfig({
  plugins: [seoMarkupPlugin, react()],
  build: {
    rollupOptions: {
      input: htmlEntries,
    },
  },
})
