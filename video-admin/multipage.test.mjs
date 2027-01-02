import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {metadata,validateCatalog,touchServicePages,SERVICES,SITE,videoPath} from './catalog.mjs';
import {injectVideos} from '../scripts/publish-video-pages.mjs';

const [app,software,seo,website,landing,ecommerce]=Object.keys(SERVICES);
const now='2027-01-02T12:00:00.000Z';
const base={title:'Original demonstration video',description:'A useful demonstration of how a business can collect enquiries.',duration:10,width:720,height:1280,bytes:5000,uploadDate:now,updatedAt:now};
function video(id,placement){
 return {...base,...placement,id,videoUrl:SITE+'/media/videos/'+id+'.mp4',posterUrl:SITE+'/media/videos/'+id+'.webp'};
}
const raw=(items,pendingDeletes=[],pageDates={})=>({version:1,items,pendingDeletes,pageDates});
test('legacy records still load and new selections are deduplicated, allowlisted and nonempty',()=>{
 const data=validateCatalog(raw([video('legacy-video-001',{service:app})],[{id:'cleanup-video-001',title:'Pending cleanup video',service:seo}]));
 assert.deepEqual(data.items[0].services,[app]);
 assert.deepEqual(data.pendingDeletes[0].services,[seo]);
 const m=metadata({...base,service:website,services:[app,website,landing,app,ecommerce]});
 assert.deepEqual(m.services,[website,app,landing,ecommerce]);assert.equal(m.service,website);
 assert.throws(()=>metadata({...base,service:website,services:[]}));
 assert.throws(()=>metadata({...base,services:['../../private']}));
 assert.throws(()=>metadata({...base,services:[null]}));
 assert.throws(()=>metadata({...base,services:'website'}));
 assert.throws(()=>metadata({...base,service:'constructor'}));
 assert.equal(metadata({...base,services:Object.keys(SERVICES)}).services.length,Object.keys(SERVICES).length);
});
test('placement edits and deletion can update every affected service lastmod',()=>{
 const touched=touchServicePages({[app]:'2026-12-31'},[app,website,landing,landing],now.slice(0,10));
 assert.deepEqual(touched,{[app]:'2027-01-02',[website]:'2027-01-02',[landing]:'2027-01-02'});
 const pending=validateCatalog(raw([],[{id:'cleanup-video-002',title:'Pending cleanup video',service:website,services:[website,landing,ecommerce]}]));
 assert.deepEqual(pending.pendingDeletes[0].services,[website,landing,ecommerce]);
});
async function built(items,dates={}){
 const dist=await mkdtemp(join(tmpdir(),'cch-video-multipage-test-'));
 for(const id of Object.keys(SERVICES)){
  await mkdir(join(dist,id));
  await writeFile(join(dist,id,'index.html'),'<html><head></head><body><main><h1>'+SERVICES[id]+'</h1></main></body></html>');
 }
 await writeFile(join(dist,'sitemap.xml'),'<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+Object.keys(SERVICES).map(id=>'<url><loc>'+SITE+'/'+id+'/</loc><lastmod>2026-12-31</lastmod></url>').join('')+'</urlset>');
 await injectVideos(raw(items,[],dates),dist);
 return dist;
}
test('one media asset and one watch URL placed on four pages; retained legacy item and unselected pages',async()=>{
 const id='multi-video-example-001',v=video(id,{service:website,services:[website,landing,ecommerce,software]});
 const old=video('legacy-video-002',{service:app});
 const dist=await built([v,old],touchServicePages({},v.services,now.slice(0,10)));
 try{
  for(const page of Object.keys(SERVICES)){
   const h=await readFile(join(dist,page,'index.html'),'utf8');
   assert.equal(h.includes(videoPath(v)),v.services.includes(page),page);
   assert.equal(h.includes(videoPath(old)),page===app,page);
   if(v.services.includes(page)){assert.equal((h.match(/class="cch-video-card"/g)||[]).length,1);assert.ok(h.includes('loading="lazy"'));}
  }
  const watch=await readFile(join(dist,'videos',id,'index.html'),'utf8');
  assert.ok(watch.includes('rel="canonical" href="'+SITE+videoPath(v)+'"'));
  for(const page of v.services)assert.ok(watch.includes('href="/'+page+'/"'));
  const sitemap=await readFile(join(dist,'sitemap.xml'),'utf8');
  assert.equal(sitemap.split('<loc>'+SITE+videoPath(v)+'</loc>').length-1,1);
  assert.equal(sitemap.split('<video:content_loc>'+v.videoUrl+'</video:content_loc>').length-1,1);
  assert.ok(sitemap.includes('<loc>'+SITE+'/'+landing+'/</loc><lastmod>2027-01-02</lastmod>'));
 }finally{await rm(dist,{recursive:true,force:true})}
});
test('rebuild after changing placements removes unchecked page; no duplicate cards; deletion removes all placements and watch entries',async()=>{
 const id='multi-video-example-002',v=video(id,{service:website,services:[website,landing]});
 let dist=await built([v]);
 try{assert.ok((await readFile(join(dist,website,'index.html'),'utf8')).includes(videoPath(v)));assert.ok((await readFile(join(dist,landing,'index.html'),'utf8')).includes(videoPath(v)))}finally{await rm(dist,{recursive:true,force:true})}
 dist=await built([{...v,service:landing,services:[landing,ecommerce]}]);
 try{assert.ok(!(await readFile(join(dist,website,'index.html'),'utf8')).includes(videoPath(v)));assert.ok((await readFile(join(dist,ecommerce,'index.html'),'utf8')).includes(videoPath(v)))}finally{await rm(dist,{recursive:true,force:true})}
 dist=await built([]);
 try{for(const page of Object.keys(SERVICES))assert.ok(!(await readFile(join(dist,page,'index.html'),'utf8')).includes(videoPath(v)));
 assert.ok(!(await readFile(join(dist,'sitemap.xml'),'utf8')).includes(videoPath(v)));
 await assert.rejects(readFile(join(dist,'videos',id,'index.html'),'utf8'))}finally{await rm(dist,{recursive:true,force:true})}
});
