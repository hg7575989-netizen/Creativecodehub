import fs from 'node:fs';
import path from 'node:path';

const rootDir = 'C:/Users/LENOVO/OneDrive/Desktop/creative code hub/Creativecodehub';
const pages = [
  'index.html',
  'application-development-lucknow/index.html',
  'branding-and-logo-design-lucknow/index.html',
  'digital-marketing-services/index.html',
  'ecommerce-website-development-lucknow/index.html',
  'landing-page-design-lucknow/index.html',
  'seo-services-lucknow/index.html',
  'social-media-marketing-lucknow/index.html',
  'software-development-lucknow/index.html',
  'video-editing-services-lucknow/index.html',
  'website-development-lucknow/index.html',
  'youtube-automation-services/index.html'
];

for (const p of pages) {
  const full = path.join(rootDir, p);
  if (!fs.existsSync(full)) {
    console.log('MISSING: ' + p);
    continue;
  }
  const content = fs.readFileSync(full, 'utf8');
  const titleMatch = content.match(/<title>(.*?)<\/title>/is);
  const title = titleMatch ? titleMatch[1].trim() : 'MISSING';

  const descMatch = content.match(/<meta\s+name="description"\s+content="([^"]*)"/is);
  const desc = descMatch ? descMatch[1].trim() : 'MISSING';

  const canonicalMatch = content.match(/<link\s+rel="canonical"\s+href="([^"]*)"/is);
  const canonical = canonicalMatch ? canonicalMatch[1].trim() : 'MISSING';

  const h1s = content.match(/<h1[^>]*>[\s\S]*?<\/h1>/gis) || [];
  const h2s = content.match(/<h2[^>]*>[\s\S]*?<\/h2>/gis) || [];
  const h3s = content.match(/<h3[^>]*>[\s\S]*?<\/h3>/gis) || [];
  const schemas = content.match(/<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/gis) || [];

  console.log('=== PAGE: ' + p);
  console.log('  Title (' + title.length + '): ' + title);
  console.log('  Meta Desc (' + desc.length + '): ' + desc);
  console.log('  Canonical: ' + canonical);
  console.log('  H1: ' + h1s.length + ' | H2: ' + h2s.length + ' | H3: ' + h3s.length);
  console.log('  Schema blocks: ' + schemas.length);
}
