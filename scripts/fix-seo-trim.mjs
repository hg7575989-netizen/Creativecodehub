import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const rootDir = process.cwd()

// Remaining out-of-range pages: exact (title, description) with length ranges
// Title target: 50-60 chars | Description target: 145-160 chars
const fixes = {
  'index.html': {
    title: 'Creative Code Hub | Website Development Company Lucknow', // 57
    desc: 'Creative Code Hub builds websites, applications, software and SEO-ready digital experiences for Lucknow businesses with WhatsApp enquiries starting from ₹5000',
    descNew: 'Creative Code Hub builds websites, apps, software and SEO-ready digital experiences for Lucknow businesses with WhatsApp enquiries starting from ₹5000',
  },
  'ecommerce-website-development-lucknow/index.html': {
    title: 'E-commerce Website Development Lucknow | Creative Code Hub', // 58
    descNew: 'E-commerce website development in Lucknow for product businesses that need a clearer catalogue, mobile-first shopping flow and practical platform plan from ₹5000',
  },
  'landing-page-design-lucknow/index.html': {
    title: 'Landing Page Design Services Lucknow | Creative Code Hub', // 56
    descNew: 'Landing page design in Lucknow for campaigns that need clearer messaging, focused sections, qualified enquiries and professional conversion-focused design',
  },
  'seo-services-lucknow/index.html': {
    title: 'SEO Services in Lucknow | AEO GEO | Creative Code Hub', // 53
    descNew: 'SEO, AEO and GEO services in Lucknow for technical improvements, local visibility, answer-ready content and stronger organic search foundations.',
  },
  'social-media-marketing-lucknow/index.html': {
    title: 'Social Media Marketing Lucknow | Creative Code Hub', // 50
    descNew: 'Social media marketing in Lucknow for stronger brand visibility, better content and more Instagram and Facebook enquiries with campaign management.',
  },
  'website-development-lucknow/index.html': {
    title: 'Website Development Lucknow | Creative Code Hub', // 47? check
    descNew: 'Mobile-friendly website development in Lucknow for small businesses with SEO-ready structure, easier WhatsApp enquiries and affordable plans starting from ₹5000',
  },
  'youtube-automation-services/index.html': {
    title: 'YouTube Automation Services Lucknow | Creative Code Hub', // 55
    desc: null,
  },
}

for (const [rel, fix] of Object.entries(fixes)) {
  const filePath = resolve(rootDir, rel)
  const html = readFileSync(filePath, 'utf8')
  let newHtml = html

  if (fix.title) {
    newHtml = newHtml.replace(/<title>[^<]+<\/title>/i, `<title>${fix.title}</title>`)
    newHtml = newHtml.replace(/<meta\s+property="og:title"\s+content="[^"]*"/i, `<meta property="og:title" content="${fix.title}" />`)
    newHtml = newHtml.replace(/<meta\s+name="twitter:title"\s+content="[^"]*"/i, `<meta name="twitter:title" content="${fix.title}" />`)
  }

  const desc = fix.descNew || fix.desc
  if (desc) {
    newHtml = newHtml.replace(/<meta\s+name="description"\s+content="[^"]*"/i, `<meta name="description" content="${desc}" />`)
    newHtml = newHtml.replace(/<meta\s+property="og:description"\s+content="[^"]*"/i, `<meta property="og:description" content="${desc}" />`)
    newHtml = newHtml.replace(/<meta\s+name="twitter:description"\s+content="[^"]*"/i, `<meta name="twitter:description" content="${desc}" />`)
  }

  writeFileSync(filePath, newHtml, 'utf8')
  console.log(`Updated: ${rel}`)
}
