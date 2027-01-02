// Build fast, crawlable information pages from the same public business data as the homepage.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const SITE = 'https://creativecodehub.co.in'
const RELEASE_DATE = '2027-01-02'
const routes = [
  ['Home', '/'], ['Services', '/services/'], ['Projects', '/projects/'],
  ['Products', '/#pricing'], ['About', '/about/'], ['Contact', '/contact/'],
]
const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))
const a = (href, label, attrs = '') => `<a href="${escape(href)}"${attrs ? ' ' + attrs : ''}>${escape(label)}</a>`
const external = (href, label) => a(href, label, 'target="_blank" rel="noopener noreferrer"')
const address = 'S-468, Transport Nagar, Lucknow, Uttar Pradesh 226012, India'
const maps = 'https://www.google.com/maps/place/Creative+Code+Hub+%7C+Web+Development/data=!4m2!3m1!1s0x0:0xba147109bc295253'
const css = `
:root{color-scheme:dark;--bg:#15171d;--panel:#20242d;--ink:#f4f3f0;--muted:#b8bcc6;--accent:#ffb078;--line:#383b44;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 85% 0%,#302923 0,transparent 35%),var(--bg);color:var(--ink);line-height:1.65}a{color:var(--accent);text-underline-offset:4px}a:hover{color:#fff}a:focus-visible{outline:2px solid var(--accent);outline-offset:5px}.wrap{max-width:1150px;margin:auto;padding:0 28px}header{border-bottom:1px solid var(--line)}.top{display:flex;align-items:center;justify-content:space-between;gap:24px;padding-block:20px}.brand{display:flex;align-items:center;gap:12px;color:var(--ink);font-weight:750;text-decoration:none;white-space:nowrap}.brand img{border-radius:50%}.nav{display:flex;flex-wrap:wrap;gap:10px 22px;align-items:center}.nav a{color:var(--muted);font-size:.92rem;text-decoration:none}.nav a[aria-current=page],.nav a:hover{color:var(--accent);text-decoration:underline}.crumb{font-size:.84rem;color:var(--muted);margin:26px 0 0}.hero{padding:56px 0 45px;max-width:900px}h1,h2,h3{line-height:1.18;letter-spacing:-.035em;margin:0 0 14px}h1{font-size:clamp(2.5rem,6vw,4.7rem);font-weight:730}h2{font-size:clamp(1.65rem,3vw,2.45rem)}h3{font-size:1.25rem}p{margin:0 0 16px;color:var(--muted)}.lead{font-size:clamp(1.05rem,2vw,1.24rem);max-width:760px}.actions{display:flex;flex-wrap:wrap;gap:14px;margin-top:22px}.button{display:inline-block;background:var(--accent);color:#17191e;border:1px solid var(--accent);border-radius:9px;font-weight:700;padding:11px 20px;text-decoration:none}.button:hover{background:#ffd0ad;color:#17191e}.button.secondary{background:transparent;border-color:var(--line);color:var(--ink)}section{padding:32px 0;border-top:1px solid var(--line)}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}.grid.two{grid-template-columns:repeat(2,minmax(0,1fr))}.card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:22px;overflow:hidden}.card p:last-child{margin-bottom:0}.card h3 a{color:var(--ink)}.card h3 a:hover{color:var(--accent)}.tag{color:var(--accent);font-size:.8rem;font-weight:650;margin-bottom:12px}.shot{display:block;aspect-ratio:16/10;width:100%;height:auto;object-fit:cover;object-position:top;border-radius:9px;margin-bottom:18px;background:#101218}.list{padding-left:1.2em;color:var(--muted)}.list li{margin-bottom:8px}.cta{background:#29272b;border:1px solid #684d3c;padding:28px;border-radius:16px;margin:24px 0 48px}footer{border-top:1px solid var(--line);padding:28px 0}.footerline{display:flex;flex-wrap:wrap;gap:12px 24px;margin:20px 0}.footerline a{font-size:.9rem}small{color:var(--muted)}.skip{position:absolute;left:12px;top:-200px;background:var(--accent);color:#111;padding:10px;z-index:9}.skip:focus{top:12px}@media(max-width:820px){.top{align-items:flex-start;flex-direction:column;gap:16px}.grid{grid-template-columns:repeat(2,minmax(0,1fr))}.hero{padding:40px 0 28px}}@media(max-width:520px){.wrap{padding-inline:18px}.grid,.grid.two{grid-template-columns:1fr}.nav{gap:10px 16px}.card{padding:18px}.hero{padding-top:30px}section{padding:25px 0}.cta{padding:20px}.actions .button{text-align:center}}
`
function nav(path) {
  return routes.map(([name, href]) => a(href, name, href === path ? 'aria-current="page"' : '')).join('')
}
function card(title, body, href, image = '', alt = '', status = '') {
  return `<article class="card">${image ? `<img class="shot" src="${escape(image)}" alt="${escape(alt)}" width="640" height="400" loading="lazy" decoding="async">` : ''}${status ? `<p class="tag">${escape(status)}</p>` : ''}<h3>${escape(title)}</h3><p>${escape(body)}</p>${href ? href : ''}</article>`
}
function section(title, contents, two = false) {
  return `<section><h2>${escape(title)}</h2><div class="grid${two ? ' two' : ''}">${contents}</div></section>`
}
// Match the homepage's public business identifier. The office and service area are distinct.
function businessIdentity(brand) {
  return {
    '@type':'LocalBusiness', '@id':SITE+'/#organization', name:'Creative Code Hub', url:SITE+'/',
    foundingDate:'2025-04-01', founder:{'@type':'Person','@id':SITE+'/#founder',name:'Harshit Gupta'},
    address:{'@type':'PostalAddress',streetAddress:'S-468, Transport Nagar',addressLocality:'Lucknow',
      addressRegion:'Uttar Pradesh',postalCode:'226012',addressCountry:'IN'},
    areaServed:['Lucknow','Uttar Pradesh','India'], email:brand.email, telephone:brand.phone,
    hasMap:maps, sameAs:[maps,brand.socialLinks.instagram,brand.socialLinks.facebook]
  }
}

// Build the public guide and catalogue from the published routes, never from the legacy root files.
function publishGuide(dist, brand, pages, directory, price) {
  const services = [...directory].map(([path, name]) => ({name, url:SITE+path}))
  const links = pages.map(p => ({name:p.label, url:SITE+p.path}))
  const catalog = {
    organization:businessIdentity(brand), pages:links, services,
    businessWebsite:{startingPrice:price, scope:'Business website. Confirm the pages, integrations and recurring costs before booking.',
      url:SITE+'/website-development-lucknow/'},
    projectStatus:SITE+'/projects/', contact:SITE+'/contact/'
  }
  writeFileSync(resolve(dist,'ai-catalog.json'),JSON.stringify(catalog,null,2)+'\n')
  const guide = resolve(dist,'llms.txt')
  const summary = readFileSync(guide,'utf8').trimEnd()
  const index = [
    '## Official pages for customers across India',
    ...links.map(p => '- ['+p.name+']('+p.url+')'),
    '- [Service catalogue (JSON)]('+SITE+'/ai-catalog.json)',
    '',
    'Creative Code Hub is based in Transport Nagar, Lucknow. Businesses across India can review project requirements and designs remotely. The Projects page distinguishes published apps, live websites, private software and work in development.',
    'For All World Express, the public logistics website and the management software in development are separate projects.'
  ].join('\n')
  if (!summary.includes(SITE+'/ai-catalog.json')) writeFileSync(guide,summary+'\n\n'+index+'\n')
}

function page({path, label, title, description, heading, intro, body, type}, brand) {
  const canonical = SITE + path
  const crumbs = [
    {'@type':'ListItem', position:1, name:'Home', item:SITE + '/'},
    {'@type':'ListItem', position:2, name:label, item:canonical},
  ]
  const graph = {'@context':'https://schema.org','@graph':[
    {'@type':type,'@id':canonical + '#webpage',url:canonical,name:title,description,inLanguage:'en-IN',isPartOf:{'@id':SITE+'/#website'},about:{'@id':SITE+'/#organization'},breadcrumb:{'@id':canonical+'#breadcrumb'}},
    {'@type':'BreadcrumbList','@id':canonical+'#breadcrumb',itemListElement:crumbs},
  ]}
  if (type === 'AboutPage') {
    graph['@graph'][0].mainEntity = {'@id':SITE+'/#organization'}
    graph['@graph'].push(businessIdentity(brand))
  }
  return `<!doctype html>
<!-- cch-hub -->
<html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title><meta name="description" content="${escape(description)}"><meta name="robots" content="index, follow, max-image-preview:large"><link rel="canonical" href="${canonical}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Creative Code Hub"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${canonical}"><link rel="icon" href="/creative-code-hub-circular-128.webp" type="image/webp">
<style>${css}</style><script type="application/ld+json">${JSON.stringify(graph).replace(/</g,'\\u003c')}</script>
<script defer src="/whatsapp-config.js"></script><script defer src="/site-behavior.js"></script></head>
<body><a class="skip" href="#main">Skip to content</a><header><div class="wrap top"><a class="brand" href="/"><img src="/creative-code-hub-circular-128.webp" alt="" width="42" height="42">Creative Code Hub</a><nav class="nav" aria-label="Primary navigation">${nav(path)}</nav></div></header>
<main id="main" class="wrap"><nav class="crumb" aria-label="Breadcrumb"><a href="/">Home</a> / ${escape(label)}</nav><div class="hero"><h1>${escape(heading)}</h1><p class="lead">${escape(intro)}</p></div>${body}</main>
<footer><div class="wrap"><strong>Creative Code Hub</strong><p>Digital development and SEO services from Lucknow, serving businesses across India.</p><nav class="footerline" aria-label="Footer navigation">${nav(path)}${a('/privacy-policy/','Privacy policy')}</nav><p>${a('mailto:'+brand.email,brand.email)} · ${a('tel:'+brand.phone,brand.phoneDisplay)}</p><small>${escape(address)}</small></div></footer></body></html>`
}
export function publishSiteHubs(dist, {brand, services, projects, values, processSteps, businessWebsitePrice}) {
  const wa = 'https://wa.me/' + brand.whatsappNumber + '?text=' + encodeURIComponent('Hello Creative Code Hub, I would like to discuss a project.')
  const contact = `<div class="cta"><h2>Let's discuss your project</h2><p>Share what you want your customers or team to be able to do. We can help you choose a suitable solution.</p><div class="actions">${a('/contact/','Contact us','class="button"')}${a(wa,'Chat on WhatsApp','class="button secondary"')}</div></div>`
  const byPath = new Map(services.filter(s=>!['Website Redesign','UI/UX Design'].includes(s.title)).map(s=>[s.href,s]))
  const directory = new Map()
  function service(path, title, note = '') {
    const s = byPath.get(path)
    if (!s) throw new Error('Missing service: '+path)
    directory.set(path, title || s.title)
    return card(title || s.title, s.text + (note ? ' ' + note : ''), a(path,'Explore ' + (title || s.title)))
  }
  const servicesBody = section('Websites, apps & business software',[
    service('/website-development-lucknow/','Business Website Development','Includes website redesign. Websites start at '+businessWebsitePrice+'.'),
    service('/application-development-lucknow/','Mobile App Development'),
    service('/software-development-lucknow/','Custom Software Development'),
    service('/landing-page-design-lucknow/'),
    service('/ecommerce-website-development-lucknow/'),
  ].join('')) + section('Search visibility & marketing',[
    service('/seo-services-lucknow/','SEO Services (AEO & GEO)'),
    service('/digital-marketing-services/'),
    service('/social-media-marketing-lucknow/'),
  ].join('')) + section('Brand, design & content',[
    service('/branding-and-logo-design-lucknow/','Branding & Graphic Design','UI/UX design is also available.'),
    service('/video-editing-services-lucknow/'),
    service('/youtube-automation-services/'),
  ].join('')) + `<section><h2>Which service suits your business?</h2><ul class="list"><li>Choose a business website to explain your services and generate enquiries.</li><li>Choose a landing page for one offer or a marketing campaign.</li><li>Choose an online store to display products and accept orders.</li><li>Choose a mobile app for customers who need to return regularly, or business software to simplify team workflows.</li><li>Choose SEO to improve the discoverability and usefulness of an existing website.</li></ul><p>${a('/projects/','Explore our actual projects')} before deciding, or ${a('/#pricing','compare starting prices')}.</p></section>` + contact
  const img = file => existsSync(resolve(dist,file.slice(1))) ? file : ''
  const travel = projects.find(p=>p.name === 'Green Vacations')
  if (!travel) throw new Error('Missing Green Vacations portfolio entry')
  const webWork = [
    card(travel.name,travel.description,external(travel.href,'View live travel platform'),img(travel.image),travel.alt,'Live public project'),
    card('AMCare India','Healthcare software for private use. The public site provides care information and a consultation enquiry path; private screens and client data are not shown.',external('https://amcareindia.com/','View public website'),img('/amcare-india-public-preview.jpg'),'AMCare India public healthcare website','Private-use software · public preview'),
    card('All World Express','Logistics management software is in development. You can explore the company’s existing public website; the management system is not yet live.',external('https://allworldexpress.in/','View public website'),img('/allworldexpress-optimized.jpg'),'All World Express public logistics company website','Management software · in development'),
    card('Hopefully','Customer-facing e-commerce website featuring products and enquiry paths.',external('https://hopefully.in/','View live website'),'','','Live public website'),
  ].join('')
  const apps = [
    ['Caarzzy','A mobile ride experience with ride history and route information.','com.caarzzy.app'],
    ['Interior-Hub','An interior design project workspace for teams.','com.interior_hub'],
    ['Style40','An app for exploring visual interior design inspiration.','com.style40.app'],
    ['Pashu Parivar','A mobile experience for livestock discovery and listings.','com.pashu_parivar'],
  ].map(([name, desc, id])=>card(name,desc,external('https://play.google.com/store/apps/details?id='+id,'View '+name+' on Google Play'),'','','Android application')).join('')
  const buyingExamples = `<section><h2>Does a travel website need instant checkout?</h2><p>When a trip needs a custom quote, a searchable catalogue can take the customer from browsing to a specific enquiry. Green Vacations shows how this works.</p><ol class="list"><li><strong>Shortlist a trip.</strong> In the holiday catalogue, choose a duration such as 5 to 7 days and filter by budget per person.</li><li><strong>Request a quote.</strong> The traveller sends an enquiry and receives a reference number. The travel team then prepares an itinerary and an itemised quote.</li><li><strong>Confirm the details.</strong> The traveller can ask for changes before approval. A booking requires written confirmation from Green Vacations.</li></ol><p>${external('https://www.greenvacations.co/holidays','Try the live holiday filters')} or ${a('/ecommerce-website-development-lucknow/','compare a catalogue with online checkout')} for your business.</p></section><section><h2>When does a mobile app make sense?</h2><p>In Caarzzy, a driver can publish a shared ride and a passenger can request a seat. Both need to follow updates after that first request. This ongoing interaction is a reason to consider an app. For a one-time quote, a website enquiry form may be enough.</p><p>Caarzzy is listed on Google Play by Trust and Technology. ${a('/application-development-lucknow/','See the app features and publisher details')}.</p></section>`
  const projectBody = section('Published mobile applications',apps,true) + section('Software & website projects',webWork,true) + buyingExamples + `<section><h2>Explore the development services</h2><p>See the types of applications and systems we can build for your own business.</p><div class="actions">${a('/application-development-lucknow/','Mobile app development','class="button secondary"')}${a('/software-development-lucknow/','Software development','class="button secondary"')}${a('/website-development-lucknow/','Website development','class="button secondary"')}</div></section>` + contact
  const remoteWork = `<section><h2>Can we work together if my business is outside Lucknow?</h2><p>Yes. Our team in Transport Nagar, Lucknow works remotely with businesses across India. Send us your current website, the customers you serve and one task they should be able to complete. We can review the scope and design with you online.</p><p>For example, a travel agency might need visitors to shortlist trips and request a quote. An online shop might need a cart and payment gateway. These involve different work, so ask for the build cost and recurring fees separately.</p><p>To verify a proposal from Creative Code Hub, check the domain <strong>creativecodehub.co.in</strong> and use ${a('/contact/','our official contact details')} to confirm the project with our team.</p></section>`
  const aboutBody = `<section><h2>Our business</h2><div class="grid two">${card('Founder & owner','Harshit Gupta founded Creative Code Hub on 1 April 2025. We build websites, applications and business software, and help businesses improve search visibility.')}${card('Based in Lucknow, serving India',address+'. We work with businesses across India and can coordinate project requirements, design reviews and development remotely.',external(maps,'View business on Google Maps'))}</div></section>` + remoteWork + section('How we work',processSteps.map(s=>card(s.title,s.text)).join('')) + section('What matters to us',values.map(s=>card(s.title,s.text)).join(''),true) + `<section><h2>Explore our work and services</h2><p>${a('/projects/','See live projects and their current status')} or ${a('/services/','browse all digital services')} to find the right starting point.</p></section>` + contact
  const numbers = brand.phoneNumbers.map(n=>`<li>${escape(n.label)}: ${a('tel:'+n.value,n.display)}</li>`).join('')
  const contactBody = `<section><h2>Get in touch</h2><div class="grid two"><article class="card"><h3>Call or WhatsApp</h3><ul class="list">${numbers}</ul>${a(wa,'Open WhatsApp','class="button"')}</article><article class="card"><h3>Email & business location</h3><p>${a('mailto:'+brand.email,brand.email)}</p><p>${escape(address)}</p>${external(maps,'Open Google Maps')}<p>Remote project coordination is available across India.</p></article></div></section><section><h2>What to share for a project quote</h2><ul class="list"><li>Your business name and the service you need.</li><li>What customers or staff should be able to do on the website, app or software.</li><li>Your current website or example links, if available.</li><li>Preferred timeline and any budget or feature requirements.</li></ul><div class="actions">${a('/#contact','Use our enquiry form','class="button"')}${a('/services/','Browse services','class="button secondary"')}</div></section><section><h2>Connect with Creative Code Hub</h2><p>${external(brand.socialLinks.instagram,'Instagram')} · ${external(brand.socialLinks.facebook,'Facebook')} · ${a('/privacy-policy/','Privacy policy')}</p></section>`
  const pages = [
    {path:'/services/',label:'Services',title:'Web, App, Software & SEO Services in India | Creative Code Hub',description:'Explore Creative Code Hub’s website, mobile app, custom software, SEO, branding and digital marketing services for businesses across India.',heading:'Digital services for your business',intro:'From websites and mobile apps to custom software and SEO, find the right solution for your goals. Based in Lucknow, working with businesses across India.',body:servicesBody,type:'CollectionPage'},
    {path:'/projects/',label:'Projects',title:'Live App, Website & Software Projects | Creative Code Hub',description:'Explore Creative Code Hub’s Android app portfolio, live websites and software projects, including Green Vacations, Caarzzy and more.',heading:'Our projects',intro:'See actual published apps, live websites, and software work—with the current status of each project clearly identified.',body:projectBody,type:'CollectionPage'},
    {path:'/about/',label:'About',title:'About Creative Code Hub | Digital Agency in Lucknow, India',description:'Meet Creative Code Hub, founded by Harshit Gupta in Lucknow in 2025. We provide website, app, software development and SEO services across India.',heading:'About Creative Code Hub',intro:'Creative Code Hub is a digital development and search optimisation business based in Transport Nagar, Lucknow. We help businesses across India plan, build and improve their digital presence.',body:aboutBody,type:'AboutPage'},
    {path:'/contact/',label:'Contact',title:'Contact Creative Code Hub | Project Enquiries Across India',description:'Contact Creative Code Hub in Lucknow for website, app, software and SEO project enquiries across India. Reach us by phone, WhatsApp or email.',heading:'Tell us about your project',intro:'Discuss a website, mobile app, business software or search visibility project with Creative Code Hub. Contact us directly from anywhere in India.',body:contactBody,type:'ContactPage'},
  ]
  for (const p of pages) {
    const folder = resolve(dist,p.path.slice(1))
    const file = resolve(folder,'index.html')
    if (existsSync(file) && !readFileSync(file,'utf8').includes('<!-- cch-hub -->')) throw new Error('Refusing to overwrite existing page: '+p.path)
    mkdirSync(folder,{recursive:true})
    writeFileSync(file,page(p,brand))
  }
  publishGuide(dist, brand, pages, directory, businessWebsitePrice)
  // Retain every existing service URL and its content; add only a small shared navigation.
  for (const path of new Set(services.map(s=>s.href))) {
    const file = resolve(dist,path.slice(1),'index.html')
    if (!existsSync(file)) throw new Error('Missing existing service page: '+path)
    const html = readFileSync(file,'utf8')
    if (html.includes('data-cch-hub-nav')) continue
    const links = routes.filter(([label])=>!['Home','Products'].includes(label)).map(([label,href])=>a(href,label,'style="color:inherit;text-decoration:underline;text-underline-offset:3px"')).join('')
    const footerNav = `<nav data-cch-hub-nav aria-label="Explore Creative Code Hub" style="display:flex;flex-wrap:wrap;justify-content:center;gap:12px 24px;padding:18px 12px;font-size:.92rem">${links}</nav>`
    if (!/<\/footer\s*>/i.test(html)) throw new Error('Missing footer on '+path)
    writeFileSync(file,html.replace(/<\/footer\s*>/i,footerNav+'</footer>'))
  }
  const sitemapPath = resolve(dist,'sitemap.xml')
  let sitemap = readFileSync(sitemapPath,'utf8')
  if (!sitemap.includes('</urlset>')) throw new Error('Invalid sitemap')
  const additions = pages.filter(p=>!sitemap.includes('<loc>'+SITE+p.path+'</loc>')).map(p=>`  <url><loc>${SITE+p.path}</loc><lastmod>${RELEASE_DATE}</lastmod></url>\n`).join('')
  sitemap = sitemap.replace('</urlset>',additions+'</urlset>')
  writeFileSync(sitemapPath,sitemap)
  console.log('Published 4 crawlable site hubs and connected service navigation.')
}
