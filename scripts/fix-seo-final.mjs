import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const rootDir = process.cwd()

const fixes = {
  'ecommerce-website-development-lucknow/index.html': {
    desc: 'E-commerce website development in Lucknow for product businesses that need a clearer catalogue mobile-first shopping flow and practical platform from ₹5000',
  },
  'seo-services-lucknow/index.html': {
    desc: 'SEO, AEO and GEO services in Lucknow for technical improvements, local visibility, answer-ready content and stronger organic search foundations for growth',
  },
  'software-development-lucknow/index.html': {
    title: 'Custom Software Development Lucknow | Creative Code Hub', // 53
    desc: 'Software and application development in Lucknow for custom dashboards portals mobile-ready tools business workflows tailored to enterprise small business needs',
  },
  'website-development-lucknow/index.html': {
    title: 'Custom Website Development Lucknow | Creative Code Hub', // 54
    desc: 'Mobile-friendly website development in Lucknow for small businesses with SEO-ready structure easier WhatsApp enquiries affordable plans starting from ₹5000',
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

  if (fix.desc) {
    newHtml = newHtml.replace(/<meta\s+name="description"\s+content="[^"]*"/i, `<meta name="description" content="${fix.desc}" />`)
    newHtml = newHtml.replace(/<meta\s+property="og:description"\s+content="[^"]*"/i, `<meta property="og:description" content="${fix.desc}" />`)
    newHtml = newHtml.replace(/<meta\s+name="twitter:description"\s+content="[^"]*"/i, `<meta name="twitter:description" content="${fix.desc}" />`)
  }

  writeFileSync(filePath, newHtml, 'utf8')
  console.log(`Updated: ${rel}`)
}
