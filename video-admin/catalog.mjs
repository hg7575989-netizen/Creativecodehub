// Only public, reviewed video metadata may enter the catalog.
export const SITE = 'https://creativecodehub.co.in';
export const SERVICES = Object.freeze({
  'application-development-lucknow':'Application Development',
  'software-development-lucknow':'Software Development',
  'seo-services-lucknow':'SEO, AEO & GEO',
  'website-development-lucknow':'Business Website Development',
  'landing-page-design-lucknow':'Landing Page Development',
  'ecommerce-website-development-lucknow':'E-commerce Website Development',
  'branding-and-logo-design-lucknow':'Branding & Graphic Design',
  'social-media-marketing-lucknow':'Social Media Marketing',
  'digital-marketing-services':'Digital Marketing Services',
  'video-editing-services-lucknow':'Video Editing & Branding',
  'youtube-automation-services':'YouTube Automation Services',
});
export const LIMITS = Object.freeze({ inputBytes: 60*1024*1024, outputBytes: 50*1024*1024, duration:120, items:30 });
const own=(o,k)=>Object.hasOwn(o,k);
export function cleanText(value,min,max,label) {
  if(typeof value!=='string') throw new Error(label+' is required.');
  const text=value.trim().replace(/\r\n?/g,'\n');
  if(text.length<min||text.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text)) throw new Error(label+' must contain '+min+'–'+max+' characters.');
  return text;
}
// Keep the legacy primary field for old catalog readers; the array is the full placement set.
export function pageSelection(value) {
  if(!value || typeof value!=='object') throw new Error('Select at least one service page.');
  const requested=Object.hasOwn(value,'services')?value.services:[value.service];
  if(!Array.isArray(requested)||requested.length<1||requested.length>Object.keys(SERVICES).length||
     requested.some(id=>typeof id!=='string'||!own(SERVICES,id))) throw new Error('Select at least one valid service page.');
  const unique=[...new Set(requested)];
  const service=unique.includes(value.service)?value.service:unique[0];
  return {service,services:[service,...unique.filter(id=>id!==service)]};
}
export function metadata(value) {
  const placement=pageSelection(value);
  return {title:cleanText(value.title,8,100,'Title').replace(/\s+/g,' '),description:cleanText(value.description,25,2000,'Description'),...placement};
}
// Touch every service whose published content changes, including removed placements.
export function touchServicePages(pageDates,pages,date){
  return {...pageDates,...Object.fromEntries([...new Set(pages)].map(id=>[id,date]))};
}
export function mediaUrl(url,id,type) {
  const u=new URL(url);
  const extension=type==='video'?'mp4':'webp';
  if (u.protocol!=='https:'||u.username||u.password||u.port||u.search||u.hash) throw new Error('Invalid media URL.');
  if(u.hostname==='res.cloudinary.com' && new RegExp('^/[a-zA-Z0-9_-]+/'+type+'/upload/v[0-9]+/cch-video-publisher/'+id+'\\.'+extension+'$').test(u.pathname)) return u.href;
  // Same-site media support for a bounded static deployment.
  if(u.origin===SITE && u.pathname==='/media/videos/'+id+'.'+extension) return u.href;
  throw new Error('Media URL is outside the approved storage location.');
}
export function emptyCatalog(){return {version:1,items:[],pageDates:{},pendingDeletes:[]}}
export function validateCatalog(raw) {
  if(!raw||raw.version!==1||!Array.isArray(raw.items)||raw.items.length>LIMITS.items) throw new Error('Invalid catalog.');
  const seen=new Set();
  const items=raw.items.map(x=>{
    if(!x||!/^[a-z0-9-]{12,80}$/.test(x.id)||seen.has(x.id)) throw new Error('Invalid video ID.');
    seen.add(x.id);
    const vals=metadata(x);
    if(!Number.isInteger(x.duration)||x.duration<1||x.duration>LIMITS.duration ||
       !Number.isInteger(x.width)||x.width<2||x.width>1920 ||
       !Number.isInteger(x.height)||x.height<2||x.height>1920||x.width*x.height>1920*1080 ||
       !Number.isInteger(x.bytes)||x.bytes<1||x.bytes>LIMITS.outputBytes) throw new Error('Invalid video properties.');
    const validDate=s=>typeof s==='string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(s) && Number.isFinite(Date.parse(s));
    if(!validDate(x.uploadDate)||!validDate(x.updatedAt)||(x.contentUpdatedAt!==undefined&&!validDate(x.contentUpdatedAt))) throw new Error('Invalid timestamp.');
    return {...vals,id:x.id,duration:x.duration,width:x.width,height:x.height,bytes:x.bytes,uploadDate:x.uploadDate,updatedAt:x.updatedAt,contentUpdatedAt:x.contentUpdatedAt??x.updatedAt,videoUrl:mediaUrl(x.videoUrl,x.id,'video'),posterUrl:mediaUrl(x.posterUrl,x.id,'image')};
  });
  const pageDates={};
  for(const [key,date] of Object.entries(raw.pageDates??{})) if(own(SERVICES,key)&&typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)) pageDates[key]=date;
  const pendingDeletes=raw.pendingDeletes??[];
  if(!Array.isArray(pendingDeletes)||pendingDeletes.length>LIMITS.items) throw new Error('Invalid pending cleanup list.');
  const pending=pendingDeletes.map(x=>{
    if(!x||!/^[a-z0-9-]{12,80}$/.test(x.id)||seen.has(x.id))throw new Error('Invalid cleanup record.');
    seen.add(x.id);
    return {id:x.id,title:cleanText(x.title,8,100,'Title'),...pageSelection(x)};
  });
  return {version:1,items,pageDates,pendingDeletes:pending};
}
export function videoPath(v){return '/videos/'+v.id+'/'}
