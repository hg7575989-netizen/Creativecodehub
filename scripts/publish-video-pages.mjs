import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { SITE,SERVICES,validateCatalog,videoPath } from '../video-admin/catalog.mjs';
const html=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const xml=html;
const safeJson=x=>JSON.stringify(x).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
const duration=d=>Math.floor(d/60)+':'+String(d%60).padStart(2,'0');
const schema=v=>({'@context':'https://schema.org','@type':'VideoObject',name:v.title,description:v.description,thumbnailUrl:[v.posterUrl],uploadDate:v.uploadDate,duration:'PT'+v.duration+'S',contentUrl:v.videoUrl,url:SITE+videoPath(v),mainEntityOfPage:SITE+videoPath(v),publisher:{'@type':'Organization',name:'Creative Code Hub',url:SITE}});
// Keep the original poster on the indexable watch page and in structured data.
const thumb=v=>{
  const u=new URL(v.posterUrl);
  if(u.hostname==='res.cloudinary.com')u.pathname=u.pathname.replace('/image/upload/','/image/upload/c_limit,w_360,q_auto:eco,f_webp/');
  return u.href;
};
// Studio prepends new uploads. Keep only three thumbnails per service and
// link directly to every older watch page, including without JavaScript.
const cardLimit = 3;
const moreVideos = items => {
  if (!items.length) return '';
  const links = items.map(v =>
    `<li><a style="display:block;padding:10px 0;color:inherit;text-decoration:underline;overflow-wrap:anywhere" href="${videoPath(v)}">${html(v.title)} (${duration(v.duration)})</a></li>`
  ).join('');
  return `<details style="margin-top:18px"><summary style="cursor:pointer;padding:12px 0">More videos (${items.length})</summary><ul>${links}</ul></details>`;
};
// Edit the public copy of this upload only. A later Studio edit takes priority.
function publicationCopy(v) {
  if (v.id !== 'custom-mobile-app-development-company-in-indi-9837a6e3-999' ||
      (v.contentUpdatedAt ?? v.updatedAt) !== '2027-01-01T22:40:10.646Z') return v;
  return {
    ...v,
    title: 'Mobile App Development for Orders and Bookings',
    description: [
      "Customers can browse products, place orders, book appointments and track updates in one mobile app. Your team can manage requests from a dashboard.",
      "For example, a restaurant can let customers choose dishes, pay online and check order status. A coaching centre can let students book a session and receive a reminder.",
      "How much does a business app cost? Creative Code Hub in Lucknow quotes each project based on the features, user roles and integrations you need. For a quote, tell us whether you need Android, iOS or both. Describe one customer task and list any payment or booking tools you already use. Ask for development and recurring costs separately.",
      "The ₹5,000 starting price applies to business and e-commerce websites. Mobile apps are quoted separately.",
    ].join('\n\n'),
    lastmod: v.updatedAt.slice(0,10) > '2027-01-02' ? v.updatedAt.slice(0,10) : '2027-01-02',
  };
}
const card=v=>`<article class="cch-video-card" data-orientation="${v.height>=v.width?'portrait':'landscape'}"><div class="cch-video-frame"><a class="cch-video-play" href="${videoPath(v)}" data-video="${html(v.videoUrl)}" data-poster="${html(v.posterUrl)}" data-width="${v.width}" data-height="${v.height}" data-duration="${duration(v.duration)}" aria-label="Play ${html(v.title)}"><img src="${html(thumb(v))}" data-original="${html(v.posterUrl)}" alt="${html(v.title)} — video preview" loading="lazy" decoding="async" fetchpriority="low" width="360" height="${Math.max(1,Math.round(360*v.height/v.width))}"><span class="cch-video-icon" aria-hidden="true">▶</span><span class="cch-video-time">${duration(v.duration)}</span></a></div><div class="cch-video-body"><h3><a href="${videoPath(v)}">${html(v.title)}</a></h3><p>${html(previewText(v))}</p><a class="cch-video-watch-link" href="${videoPath(v)}">Full video &amp; details →</a></div></article>`;
const section=items=>`<section class="cch-video-section" aria-labelledby="cch-video-heading"><h2 id="cch-video-heading">Videos &amp; updates</h2><p>Choose a video to watch. Explore its full page for more details.</p><div class="cch-video-grid">${items.slice(0,cardLimit).map(card).join('')}</div>${moreVideos(items.slice(cardLimit))}</section>`;
// Keep previews readable when a long social caption is used as the description.
const previewText=v=>{
  const first = v.description.split(/\n\s*\n/, 1)[0].trim();
  const text=(first.length >= 60 ? first : v.description).replace(/\s+/g,' ').trim();
  if(text.length<=160)return text;
  const short=text.slice(0,159).replace(/\s+\S*$/,'').trimEnd();
  return /[.!?।]$/.test(short) ? short : short+'…';
};
// Backward compatible with the prior single-page catalog and one canonical watch URL per video.
const placements=v=>Array.isArray(v.services)&&v.services.length?v.services:[v.service];
const relatedServices=v=>{
  const others=placements(v).filter(id=>id!==v.service);
  if(!others.length)return '';
  return '<h2>Related services</h2><ul>'+others.map(id=>'<li><a href="/'+html(id)+'/">'+html(SERVICES[id])+'</a></li>').join('')+'</ul>';
};
const watch=v=>`<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${html(v.title)} | Creative Code Hub Video</title><meta name="description" content="${html(previewText(v))}"><link rel="canonical" href="${SITE+videoPath(v)}"><meta property="og:type" content="video.other"><meta property="og:title" content="${html(v.title)}"><meta property="og:description" content="${html(previewText(v))}"><meta property="og:url" content="${SITE+videoPath(v)}"><meta property="og:image" content="${html(v.posterUrl)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${html(v.posterUrl)}"><link rel="icon" href="/creative-code-hub-circular-128.webp" type="image/webp"><link rel="stylesheet" href="/cch-video.css"><script type="application/ld+json">${safeJson(schema(v))}</script></head><body class="cch-watch"><header><a href="/" class="cch-watch-brand">Creative Code Hub</a><a href="/${v.service}/">Explore ${html(SERVICES[v.service])}</a></header><main><nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/${v.service}/">${html(SERVICES[v.service])}</a> / Video</nav><h1>${html(v.title)}</h1><div class="cch-watch-player"><video controls playsinline preload="none" style="width:min(100%,${v.width}px,${(70*v.width/v.height).toFixed(4)}vh);height:auto;aspect-ratio:${v.width}/${v.height};object-fit:contain" poster="${html(v.posterUrl)}" width="${v.width}" height="${v.height}" src="${html(v.videoUrl)}">Your browser does not support video. <a href="${html(v.videoUrl)}">Open video</a>.</video></div><div class="cch-watch-info"><p class="cch-watch-date">Published <time datetime="${v.uploadDate}">${v.uploadDate.slice(0,10)}</time> · ${duration(v.duration)}</p>${v.service==='ecommerce-website-development-lucknow'?'<a class="cch-watch-cta" href="/ecommerce-website-development-lucknow/#contact">Get an e-commerce website quote →</a>':''}<h2>About this video</h2><p class="cch-watch-description">${html(v.description)}</p><a class="cch-watch-cta" href="/${v.service}/">Learn more about ${html(SERVICES[v.service])} →</a>${relatedServices(v)}</div></main><footer><a href="/#contact">Contact Creative Code Hub</a> · <a href="/">Home</a></footer></body></html>`;
export async function injectVideos(raw,dist='dist'){
  const catalog=validateCatalog(raw);
  catalog.items = catalog.items.map(publicationCopy);
  for(const service of Object.keys(SERVICES)){
    const items=catalog.items.filter(v=>placements(v).includes(service));
    if(!items.length)continue;
    const path=resolve(dist,service,'index.html');let doc=await readFile(path,'utf8');
    if(!doc.includes('</main>')||!doc.includes('</head>'))throw new Error('No service page insertion point: '+service);
    doc=doc.replace('</head>','<link rel="stylesheet" href="/cch-video.css"><script defer src="/cch-video.js"></script></head>');
    doc=doc.replace('</main>',()=>section(items)+'</main>');
    await writeFile(path,doc);
  }
  for(const v of catalog.items){
    const path=resolve(dist,'videos',v.id);await mkdir(path,{recursive:true});await writeFile(resolve(path,'index.html'),watch(v));
  }
  const sitemap=resolve(dist,'sitemap.xml');
  let existing=await readFile(sitemap,'utf8');
  for(const [service,date] of Object.entries(catalog.pageDates)){
    existing=existing.replace(/<url>[\s\S]*?<\/url>/g,url=>{
      if(!url.includes('<loc>'+SITE+'/'+service+'/</loc>'))return url;
      const old=url.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1];
      if(old&&old>=date)return url;
      return old?url.replace(/<lastmod>[^<]+<\/lastmod>/,'<lastmod>'+xml(date)+'</lastmod>'):url.replace('</loc>','</loc>\n    <lastmod>'+xml(date)+'</lastmod>');
    });
  }
  if(catalog.items.length){
    if(!existing.includes('xmlns:video='))existing=existing.replace('<urlset ','<urlset xmlns:video="http://www.google.com/schemas/sitemap-video/1.1" ');
    const items=catalog.items.map(v=>`  <url><loc>${SITE+videoPath(v)}</loc><lastmod>${v.lastmod || v.updatedAt.slice(0,10)}</lastmod><video:video><video:thumbnail_loc>${xml(v.posterUrl)}</video:thumbnail_loc><video:title>${xml(v.title)}</video:title><video:description>${xml(v.description)}</video:description><video:content_loc>${xml(v.videoUrl)}</video:content_loc><video:duration>${v.duration}</video:duration><video:publication_date>${v.uploadDate}</video:publication_date></video:video></url>`).join('\n');
    existing=existing.replace('</urlset>',()=>items+'\n</urlset>');
  }
  await writeFile(sitemap,existing);
  console.log('Added '+catalog.items.length+' published video watch pages and '+catalog.items.reduce((n,v)=>n+placements(v).length,0)+' service-page placements.');
}
async function main(){
  const endpoint=process.env.CCH_VIDEO_MANIFEST_URL;
  if(!endpoint){console.log('Video studio catalog not configured; public site unchanged.');return;}
  const u=new URL(endpoint);
  if(u.protocol!=='https:'||!/^[-a-z0-9]+\.onrender\.com$/.test(u.hostname)||u.port||u.username||u.password||u.pathname!=='/api/build/catalog'||u.search||u.hash)throw new Error('Invalid CCH_VIDEO_MANIFEST_URL.');
  const token=process.env.CCH_VIDEO_BUILD_TOKEN;
  if(!token||token.length<32)throw new Error('Static build catalog credential missing.');
  // Only retry temporary gateway errors. Keep the same endpoint and total deadline.
  const signal=AbortSignal.timeout(180000);
  const delays=[10000,20000,30000];
  let response;
  for(let attempt=0;attempt<=delays.length;attempt++){
    response=await fetch(u,{signal,redirect:'error',headers:{Accept:'application/json',Authorization:'Bearer '+token}});
    if(![502,503,504].includes(response.status)||attempt===delays.length)break;
    await response.body?.cancel();
    const delay=delays[attempt];
    console.warn('Video catalog HTTP '+response.status+'. Retrying in '+delay/1000+'s.');
    await new Promise(resolveDelay=>setTimeout(resolveDelay,delay));
  }
  if(!response.ok)throw new Error('Video catalog unavailable (HTTP '+response.status+'). Preserving the previous production deployment.');
  const text=await response.text();if(text.length>256000)throw new Error('Video catalog exceeds limits.');
  await injectVideos(JSON.parse(text));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await main();
