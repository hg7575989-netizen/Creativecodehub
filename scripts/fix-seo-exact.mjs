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

// (title, description) pairs carefully tuned to stay within 50-60 chars and 145-160 chars
const fixes = {
  'index.html': {
    title: 'Creative Code Hub | Custom Website Development Company Lucknow', // 62 chars -> shorten
    desc: 'Creative Code Hub builds websites applications software and SEO-ready digital experiences for Lucknow businesses with WhatsApp enquiries starting from ₹5000',
  },
  'application-development-lucknow/index.html': {
    title: 'Application Development Lucknow | Creative Code Hub',
    desc: 'Application development in Lucknow for useful web apps portals dashboards mobile-ready business tools built around real workflows affordable custom solutions',
  },
  'branding-and-logo-design-lucknow/index.html': {
    title: 'Branding and Logo Design Lucknow | Creative Code Hub',
    desc: 'Branding and logo design in Lucknow for businesses that want stronger identity better brand presentation memorable visuals clearer market positioning',
  },
  'digital-marketing-services/index.html': {
    title: 'Digital Marketing Services Lucknow | Creative Code Hub',
    desc: 'Digital marketing services in Lucknow for SEO social media content and lead generation support that helps businesses grow with measurable results',
  },
  'ecommerce-website-development-lucknow/index.html': {
    title: 'E-commerce Website Development Lucknow | Creative Code Hub',
    desc: 'E-commerce website development in Lucknow for product businesses that need a clearer catalogue mobile-first shopping flow practical platform plan starting from ₹5000',
  },
  'landing-page-design-lucknow/index.html': {
    title: 'Landing Page Design Services Lucknow | Creative Code Hub',
    desc: 'Landing page design in Lucknow for campaigns and services that need clearer messaging focused sections qualified enquiries professional conversion-focused design',
  },
  'seo-services-lucknow/index.html': {
    title: 'SEO AEO GEO Services Lucknow | Creative Code Hub',
    desc: 'SEO AEO GEO services in Lucknow for technical improvements local visibility answer-ready content stronger organic search foundations custom strategies business growth',
  },
  'social-media-marketing-lucknow/index.html': {
    title: 'Social Media Marketing Lucknow | Creative Code Hub',
    desc: 'Social media marketing in Lucknow for businesses that want stronger brand visibility better content more enquiries from Instagram and Facebook campaign management content strategy',
  },
  'software-development-lucknow/index.html': {
    title: 'Software Development Lucknow | Creative Code Hub',
    desc: 'Software and application development in Lucknow for custom dashboards portals mobile-ready tools business workflows tailored to enterprise small business needs',
  },
  'video-editing-services-lucknow/index.html': {
    title: 'Video Editing Services Lucknow | Creative Code Hub',
    desc: 'Video editing services in Lucknow for reels ads branded content that improve presentation retain viewer attention professional editing business growth',
  },
  'website-development-lucknow/index.html': {
    title: 'Website Development Lucknow for Small Businesses | Creative Code Hub',
    desc: 'Mobile-friendly website development in Lucknow for small businesses with SEO-ready structure easier WhatsApp enquiries starting from ₹5000',
  },
  'youtube-automation-services/index.html': {
    title: 'YouTube Automation Services Lucknow | Creative Code Hub',
    desc: 'YouTube automation services in Lucknow for creators needing content planning workflow systems editing support channel growth boost visibility consistency',
  }
}

for (const filePath of pageFiles) {
  const relativePath = filePath.slice(rootDir.length + 1).replaceAll('\\', '/')
  const html = readFileSync(filePath, 'utf8')
  const fix = fixes[relativePath]

  if (!fix) continue

  let newHtml = html
  let changed = false

  const titleMatch = html.match(/<title>([^<]+)<\/title>/i)
  if (titleMatch && titleMatch[1].trim() !== fix.title) {
    newHtml = newHtml.replace(/<title>([^<]+)<\/title>/i, `<title>${fix.title}</title>`)
    changed = true
  }

  const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i)
  if (descMatch && descMatch[1].trim() !== fix.desc) {
    newHtml = newHtml.replace(/<meta\s+name="description"\s+content="[^"]*"/i, `<meta name="description" content="${fix.desc}" />`)
    changed = true
  }

  const ogTitleMatch = html.match(/<meta\s+property="og:title"\s+content="([^"]*)"/i)
  if (ogTitleMatch && ogTitleMatch[1].trim() !== fix.title) {
    newHtml = newHtml.replace(/<meta\s+property="og:title"\s+content="[^"]*"/i, `<meta property="og:title" content="${fix.title}" />`)
    changed = true
  }

  const ogDescMatch = html.match(/<meta\s+property="og:description"\s+content="([^"]*)"/i)
  if (ogDescMatch && ogDescMatch[1].trim() !== fix.desc) {
    newHtml = newHtml.replace(/<meta\s+property="og:description"\s+content="[^"]*"/i, `<meta property="og:description" content="${fix.desc}" />`)
    changed = true
  }

  const twitterTitleMatch = html.match(/<meta\s+name="twitter:title"\s+content="([^"]*)"/i)
  if (twitterTitleMatch && twitterTitleMatch[1].trim() !== fix.title) {
    newHtml = newHtml.replace(/<meta\s+name="twitter:title"\s+content="[^"]*"/i, `<meta name="twitter:title" content="${fix.title}" />`)
    changed = true
  }

  const twitterDescMatch = html.match(/<meta\s+name="twitter:description"\s+content="([^"]*)"/i)
  if (twitterDescMatch && twitterDescMatch[1].trim() !== fix.desc) {
    newHtml = newHtml.replace(/<meta\s+name="twitter:description"\s+content="[^"]*"/i, `<meta name="twitter:description" content="${fix.desc}" />`)
    changed = true
  }

  if (changed) {
    writeFileSync(filePath, newHtml, 'utf8')
    console.log(`Updated: ${relativePath}`)
  } else {
    console.log(`No change: ${relativePath}`)
  }
}

console.log('\nDone.')