import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createElement, StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from '../src/App.jsx'


const distIndexPath = resolve(process.cwd(), 'dist', 'index.html')
const indexHtml = readFileSync(distIndexPath, 'utf8')
const appHtml = renderToString(createElement(StrictMode, null, createElement(App)))


if (!indexHtml.includes('<div id="root"></div>')) {
  throw new Error('Expected an empty #root container in dist/index.html before prerendering.')
}


const renderedHtml = indexHtml.replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`)


writeFileSync(distIndexPath, renderedHtml, 'utf8')
console.log('Prerendered homepage into dist/index.html')


// Use only local service artwork actually present in the rendered homepage.
// Run before video publishing so both sets of entries survive the same build.
const sitemapPath = resolve(process.cwd(), 'dist', 'sitemap.xml')
const site = 'https://creativecodehub.co.in/'
if (existsSync(sitemapPath)) {
  const xml = readFileSync(sitemapPath, 'utf8')
  const artwork = new Set()
  for (const [, file] of appHtml.matchAll(/<img\b[^>]*?\ssrc="\/(service-[a-z0-9_-]+\.webp)"/gi)) {
    if (existsSync(resolve(process.cwd(), 'dist', file))) artwork.add(file)
  }
  if (artwork.size && xml.includes('xmlns:image=')) {
    const updated = xml.replace(/<url>\s*<loc>https:\/\/creativecodehub\.co\.in\/<\/loc>[\s\S]*?<\/url>/, entry => {
      const additions = [...artwork]
        .filter(file => !entry.includes('<image:loc>' + site + file + '</image:loc>'))
        .map(file => '    <image:image><image:loc>' + site + file + '</image:loc></image:image>')
      return additions.length ? entry.replace(/\s*<\/url>$/, '\n' + additions.join('\n') + '\n  </url>') : entry
    })
    if (updated !== xml) writeFileSync(sitemapPath, updated, 'utf8')
  }
}

// Publish dedicated, server-rendered navigation destinations before video publishing.
import { publishSiteHubs } from './publish-site-hubs.mjs'
import { brand, services, projects, values, processSteps, businessWebsitePrice } from '../src/siteConfig.js'
publishSiteHubs(resolve(process.cwd(), 'dist'), { brand, services, projects, values, processSteps, businessWebsitePrice })
