import { existsSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'

const rootDir = process.cwd()
const pageFiles = [resolve(rootDir, 'index.html')]

for (const entry of readdirSync(rootDir)) {
  const entryPath = resolve(rootDir, entry)
  if (!statSync(entryPath).isDirectory() || ['.git', 'dist', 'node_modules', 'public', 'scripts', 'src'].includes(entry)) continue
  const pagePath = resolve(entryPath, 'index.html')
  if (existsSync(pagePath)) pageFiles.push(pagePath)
}

// Clean keywords meta to remove spam
const cleanKeywords = {
  'index.html': 'website development company in Lucknow, website developer Lucknow, custom website design, responsive website, business website Lucknow, ecommerce website development, Lucknow web development services, affordable website design Lucknow, website starting at ₹5000, WhatsApp enquiry website',
  'application-development-lucknow/index.html': 'application development Lucknow, web application development company Lucknow, custom app development Lucknow, business portal development, dashboard development Lucknow, mobile-ready application development',
  'branding-and-logo-design-lucknow/index.html': 'branding and logo design Lucknow, logo designer Lucknow, brand identity design, business logo design Lucknow, creative branding agency Lucknow',
  'digital-marketing-services/index.html': 'digital marketing agency Lucknow, digital marketing services Lucknow, online marketing company Lucknow, lead generation services, PPC marketing Lucknow, digital marketing near Ashiyana Lucknow',
  'ecommerce-website-development-lucknow/index.html': 'ecommerce website development Lucknow, online store development Lucknow, ecommerce website design, ecommerce developer Lucknow, shopping website development Lucknow',
  'landing-page-design-lucknow/index.html': 'landing page design Lucknow, landing page development, conversion-focused landing page, high converting landing page design Lucknow, campaign landing page design',
  'seo-services-lucknow/index.html': 'SEO services Lucknow, SEO company Lucknow, AEO services, GEO services, local SEO Lucknow, technical SEO services Lucknow, SEO agency near Ashiyana Lucknow',
  'social-media-marketing-lucknow/index.html': 'social media marketing Lucknow, Instagram marketing Lucknow, Facebook marketing Lucknow, social media agency Lucknow, SMM services Lucknow',
  'software-development-lucknow/index.html': 'software development company in Lucknow, custom software development Lucknow, software developer Lucknow, business software development, enterprise software Lucknow',
  'video-editing-services-lucknow/index.html': 'video editing services Lucknow, video editor Lucknow, reels editing services, ad video editing, branded video content Lucknow',
  'website-development-lucknow/index.html': 'website development Lucknow, website design company Lucknow, best web designer in Lucknow, affordable website design Lucknow, custom web development agency Lucknow, business website starting at ₹5000, mobile-first SEO-ready website, website with WhatsApp enquiry integration',
  'youtube-automation-services/index.html': 'YouTube automation services Lucknow, YouTube channel management, content automation services, YouTube growth services, faceless YouTube channel Lucknow',
}

for (const filePath of pageFiles) {
  const relativePath = filePath.slice(rootDir.length + 1).replaceAll('\\', '/')
  let html = readFileSync(filePath, 'utf8')
  const before = html

  // Remove standalone stray '/>' lines (artifact of prior replacements):
  // a line containing only optional whitespace + '/>' + optional whitespace
  html = html.replace(/^[ \t]*\/>[ \t]*$/gm, '')

  // Collapse any now-doubled blank lines created by the removal
  html = html.replace(/\n[ \t]*\n[ \t]*\n/g, '\n\n')

  // Clean keywords meta
  const kw = cleanKeywords[relativePath]
  if (kw) {
    html = html.replace(
      /<meta\s+name="keywords"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="keywords" content="${kw}" />`
    )
  }

  if (html !== before) {
    writeFileSync(filePath, html, 'utf8')
    console.log(`Cleaned: ${relativePath}`)
  } else {
    console.log(`Already clean: ${relativePath}`)
  }
}
console.log('\nCleanup 2 done.')