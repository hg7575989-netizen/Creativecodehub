import { existsSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { URL } from 'node:url'

const rootDir = process.cwd()
const pageFiles = [resolve(rootDir, 'index.html')]

for (const entry of readdirSync(rootDir)) {
  const entryPath = resolve(rootDir, entry)
  if (!statSync(entryPath).isDirectory() || ['.git', 'dist', 'node_modules', 'public', 'scripts', 'src'].includes(entry)) continue
  const pagePath = resolve(entryPath, 'index.html')
  if (existsSync(pagePath)) pageFiles.push(pagePath)
}

// Target keyword groups per service page
const keywordTargets = {
  'index.html': {
    title: 'Creative Code Hub | Custom Website Development Company Lucknow',
    desc: 'Creative Code Hub builds websites applications software and SEO-ready digital experiences for Lucknow businesses with WhatsApp enquiries starting from ₹5000'
  },
  'application-development-lucknow/index.html': {
    title: 'Application Development Lucknow | Creative Code Hub',
    desc: 'Application development in Lucknow for useful web apps portals dashboards and mobile-ready business tools built around real workflows affordable custom solutions'
  },
  'branding-and-logo-design-lucknow/index.html': {
    title: 'Branding and Logo Design Lucknow | Creative Code Hub',
    desc: 'Branding and logo design in Lucknow for businesses that want stronger identity better brand presentation memorable visuals and clearer market positioning'
  },
  'digital-marketing-services/index.html': {
    title: 'Digital Marketing Services Lucknow | Creative Code Hub',
    desc: 'Digital marketing services in Lucknow for SEO social media content and lead generation support that helps businesses grow with measurable results'
  },
  'ecommerce-website-development-lucknow/index.html': {
    title: 'E-commerce Website Development in Lucknow | Creative Code Hub',
    desc: 'E-commerce website development in Lucknow for product businesses that need a clearer catalogue mobile-first shopping flow and a practical platform plan starting from ₹5000'
  },
  'landing-page-design-lucknow/index.html': {
    title: 'Landing Page Design Services in Lucknow | Creative Code Hub',
    desc: 'Landing page design in Lucknow for campaigns and services that need clearer messaging focused sections and qualified enquiries professional conversion-focused design'
  },
  'seo-services-lucknow/index.html': {
    title: 'SEO AEO GEO Services Lucknow | Creative Code Hub',
    desc: 'SEO AEO and GEO services in Lucknow for technical improvements local visibility answer-ready content and stronger organic search foundations custom strategies for business growth'
  },
  'social-media-marketing-lucknow/index.html': {
    title: 'Social Media Marketing in Lucknow | Creative Code Hub',
    desc: 'Social media marketing in Lucknow for businesses that want stronger brand visibility better content and more enquiries from Instagram and Facebook campaign management and content strategy'
  },
  'software-development-lucknow/index.html': {
    title: 'Software Development Lucknow | Creative Code Hub',
    desc: 'Software and application development in Lucknow for custom dashboards portals mobile-ready tools and business workflows tailored to enterprise and small business needs'
  },
  'video-editing-services-lucknow/index.html': {
    title: 'Video Editing Services Lucknow | Creative Code Hub',
    desc: 'Video editing services in Lucknow for reels ads and branded content that improve presentation and retain viewer attention professional editing for business growth'
  },
  'website-development-lucknow/index.html': {
    title: 'Website Development in Lucknow for Small Businesses | Creative Code Hub',
    desc: 'Mobile-friendly website development in Lucknow for small businesses with SEO-ready structure and easier WhatsApp enquiries starting from ₹5000'
  },
  'youtube-automation-services/index.html': {
    title: 'YouTube Automation Services | Creative Code Hub',
    desc: 'YouTube automation services in Lucknow for creators needing content planning workflow systems editing support and channel growth boost visibility and consistency'
  }
}

for (const filePath of pageFiles) {
  const relativePath = filePath.slice(rootDir.length + 1).replaceAll('\\', '/')
  const html = readFileSync(filePath, 'utf8')
  const target = keywordTargets[relativePath]

  if (!target) {
    console.log(`No keyword target for ${relativePath}, skipping`)
    continue
  }

  let newHtml = html

  // Fix title tag
  const titleRegex = /<title>([^<]+)<\/title>/i
  newHtml = newHtml.replace(titleRegex, `<title>${target.title}</title>`)

  // Fix meta description
  const descRegex = /<meta\s+name="description"\s+content="[^"]*"/i
  newHtml = newHtml.replace(descRegex, `<meta name="description" content="${target.desc}" />`)

  // Fix og:title
  const ogTitleRegex = /<meta\s+property="og:title"\s+content="[^"]*"/i
  newHtml = newHtml.replace(ogTitleRegex, `<meta property="og:title" content="${target.title}" />`)

  // Fix og:description
  const ogDescRegex = /<meta\s+property="og:description"\s+content="[^"]*"/i
  newHtml = newHtml.replace(ogDescRegex, `<meta property="og:description" content="${target.desc}" />`)

  // Fix twitter:title
  const twitterTitleRegex = /<meta\s+name="twitter:title"\s+content="[^"]*"/i
  newHtml = newHtml.replace(twitterTitleRegex, `<meta name="twitter:title" content="${target.title}" />`)

  // Fix twitter:description
  const twitterDescRegex = /<meta\s+name="twitter:description"\s+content="[^"]*"/i
  newHtml = newHtml.replace(twitterDescRegex, `<meta name="twitter:description" content="${target.desc}" />`)

  // Verify canonical starts with correct domain
  const canonicalRegex = /<link\s+rel="canonical"\s+href="([^"]+)"/i
  const canonicalMatch = html.match(canonicalRegex)
  if (canonicalMatch) {
    const canonical = canonicalMatch[1]
    if (!canonical.startsWith('https://creativecodehub.co.in/')) {
      newHtml = newHtml.replace(canonicalRegex, `<link rel="canonical" href="https://creativecodehub.co.in/${relativePath}" />`)
    }
  }

  if (newHtml !== html) {
    writeFileSync(filePath, newHtml, 'utf8')
    console.log(`Fixed: ${relativePath}`)
  } else {
    console.log(`Already OK: ${relativePath}`)
  }
}

console.log('\nSEO keyword integration complete.')