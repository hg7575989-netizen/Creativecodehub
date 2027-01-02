import http from 'node:http';
import {randomBytes,randomUUID,scryptSync,timingSafeEqual} from 'node:crypto';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {createWriteStream} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Transform} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {SERVICES,SITE,LIMITS,metadata,validateCatalog,videoPath,touchServicePages} from './catalog.mjs';
import {transcode,run} from './transcode.mjs';
import {cloudStorage,triggerDeploy} from './storage.mjs';
const env=process.env;
const store=cloudStorage(env);
const production=env.NODE_ENV==='production';
const configured=Boolean(store && env.ADMIN_PASSWORD?.length>=16 && env.PUBLIC_ORIGIN && env.RENDER_DEPLOY_HOOK && env.BUILD_TOKEN?.length>=32);
const origin=env.PUBLIC_ORIGIN ? new URL(env.PUBLIC_ORIGIN).origin : 'http://localhost:10000';
if(production&&env.PUBLIC_ORIGIN&&(!origin.startsWith('https://')||origin!==env.PUBLIC_ORIGIN))throw new Error('PUBLIC_ORIGIN must be an exact HTTPS origin without trailing slash.');
const salt=randomBytes(16), hash=env.ADMIN_PASSWORD?.length>=16?scryptSync(env.ADMIN_PASSWORD,salt,64):randomBytes(64);
const sessions=new Map();
const loginAttempts=[];
let busy=false,cached,cacheTime=0,job=null,lastStorageTest=0;
const SESSION_MS=30*60*1000;
const paths={'/':'admin.html','/admin.css':'admin.css','/admin.js':'admin.js'};
const mime={'admin.html':'text/html; charset=utf-8','admin.css':'text/css; charset=utf-8','admin.js':'text/javascript; charset=utf-8'};
function headers(res){
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive');
  res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob: https://res.cloudinary.com; media-src blob: https://res.cloudinary.com; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
  if(production)res.setHeader('Strict-Transport-Security','max-age=31536000');
}
function json(res,code,data){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data))}
function session(req){
  const id=req.headers.cookie?.match(/(?:^|;\s*)cch_admin=([a-f0-9]{64})(?:;|$)/)?.[1];
  const s=sessions.get(id);
  if(!s||s.expiry<Date.now()){sessions.delete(id);return null;}
  return {id,...s};
}
function cookie(res,id,maxAge){res.setHeader('Set-Cookie','cch_admin='+id+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+maxAge+(production?'; Secure':''))}
function assertOrigin(req){
  if(req.headers.origin!==origin)throw Object.assign(new Error('Request origin rejected.'),{status:403});
}
function auth(req,res,mutate=false){
  const s=session(req);
  if(!s){json(res,401,{error:'Sign in first.'});return null}
  if(mutate){assertOrigin(req);if(req.headers['x-csrf-token']!==s.csrf){json(res,403,{error:'Invalid session token.'});return null}}
  return s;
}
async function bodyJson(req,max=10000){
  if(!/^application\/json(?:;|$)/.test(req.headers['content-type']??''))throw Object.assign(new Error('Expected JSON.'),{status:415});
  const buffers=[];let size=0;
  for await(const c of req){size+=c.length;if(size>max)throw Object.assign(new Error('Request too large.'),{status:413});buffers.push(c)}
  try{return JSON.parse(Buffer.concat(buffers).toString('utf8'))}catch{throw Object.assign(new Error('Invalid JSON.'),{status:400})}
}
async function catalog(fresh=false){
  if(!store)throw Object.assign(new Error('Media storage is not configured.'),{status:503});
  if(!fresh&&cached&&Date.now()-cacheTime<30000)return cached;
  cached=await store.getCatalog();cacheTime=Date.now();return cached;
}
function setCache(c){cached=c;cacheTime=Date.now()}
const date=()=>new Date().toISOString().slice(0,10);
const slug=t=>t.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,45).replace(/-$/,'')||'video';
async function save(data) {
  const saved=await store.saveCatalog(data);setCache(saved);return saved;
}
const deployResponse=async saved=>{

  try{const deploy=await triggerDeploy();return {catalog:saved,deploymentStarted:deploy}}catch{return {catalog:saved,deploymentStarted:false,warning:'Catalog saved, but the website deploy did not start. Use Retry deployment.'}}
};
const safeResponse=async data=>deployResponse(await save(data));
function setJob(stage,detail={}) {job={...job,stage,...detail};console.log('Video job',stage);}
async function processUpload(dir,meta,length) {
  let id;
  try{
    setJob('checking');
    let current=await catalog(true);
    if(current.items.length+current.pendingDeletes.length>=LIMITS.items)throw new Error('The 30-video limit includes pending cleanup. Delete a video or retry cleanup first.');
    setJob('optimizing',{processingPhase:'encoding',processingPercent:0});
    const output=join(dir,'output.mp4'),poster=join(dir,'poster.webp');
    const props=await transcode(join(dir,'input'),output,poster,p=>{job={...job,processingPhase:p.phase,processingPercent:p.percent}});
    id=slug(meta.title)+'-'+randomUUID().slice(0,12);
    // Persist a cleanup record BEFORE storage writes. If the instance restarts, the owner can retry cleanup.
    setJob('preparing-storage');
    await save({...current,pendingDeletes:[...current.pendingDeletes,{id,title:meta.title,service:meta.service,services:meta.services}]});
    setJob('uploading',{uploadedParts:0});
    const media=await store.uploadMedia(id,output,poster,parts=>{job={...job,uploadedParts:parts}});
    const now=new Date().toISOString();
    const item={...meta,...props,...media,id,uploadDate:now,updatedAt:now,contentUpdatedAt:now};
    setJob('saving');
    const next=await save({...current,items:[item,...current.items],pageDates:touchServicePages(current.pageDates,meta.services,date())});
    setJob('deploying');
    const result=await deployResponse(next);
    setJob('done',{result:{...result,videoPath:videoPath(item),originalBytes:length,optimizedBytes:props.bytes}});
  }catch(err){
    const failedStage=job.stage;
    console.warn('Video job failed at',failedStage,err.name,err.storageType??'',err.storageAction??'',err.storageStatus??'');
    if(id){
      try{
        // A storage write might have succeeded although its response failed; never destroy a published item.
        const current=await catalog(true);
        if(current.items.some(x=>x.id===id)){
          const result=await deployResponse(current);
          setJob('done',{result});return;
        }
        if(current.pendingDeletes.some(x=>x.id===id)){
          await store.deleteMedia(id);
          await save({...current,pendingDeletes:current.pendingDeletes.filter(x=>x.id!==id)});
        }
      }catch{console.warn('Video cleanup pending; retry from the library.')}
    }
    const safe=err.storageStatus?err.message:failedStage==='optimizing'||failedStage==='checking'&&/30-video limit/.test(err.message)?err.message:
      'Video failed during '+failedStage+'. Check the library for pending cleanup before retrying.';
    setJob('failed',{error:safe});
  }finally{await rm(dir,{recursive:true,force:true}).catch(()=>{});busy=false;}
}
function limitBytes(max,onBytes=()=>{}){let size=0;return new Transform({transform(c,e,cb){size+=c.length;if(size<=max)onBytes(size);cb(size>max?Object.assign(new Error('Video exceeds 60 MB.'),{status:413}):null,c)}})}
const server=http.createServer(async(req,res)=>{
  headers(res);
  const path=new URL(req.url,'http://local').pathname;
  try{
    if(req.method==='GET'&&path==='/healthz')return json(res,200,{status:'ok',configured});
    if(req.method==='GET'&&path==='/robots.txt'){res.writeHead(200,{'Content-Type':'text/plain'});return res.end('User-agent: *\nDisallow: /\n')}
    if(req.method==='GET'&&Object.hasOwn(paths,path)){res.writeHead(200,{'Content-Type':mime[paths[path]]});return res.end(await readFile(new URL(paths[path],import.meta.url)))}
    // Only the static-site build can read the catalog API. It receives published metadata only.
    if(req.method==='GET'&&path==='/api/build/catalog'){
      const expected='Bearer '+(env.BUILD_TOKEN??'');const supplied=String(req.headers.authorization??'');
      if(!env.BUILD_TOKEN||Buffer.byteLength(supplied)!==Buffer.byteLength(expected)||!timingSafeEqual(Buffer.from(supplied),Buffer.from(expected)))return json(res,401,{error:'Unauthorized.'});
      const {items,pageDates,version}=await catalog(false);return json(res,200,{items,pageDates,version});
    }
    if(path==='/api/session'&&req.method==='GET'){
      const s=session(req);return json(res,200,{authenticated:!!s,configured,csrf:s?.csrf,services:SERVICES,limits:LIMITS});
    }
    if(path==='/api/login'&&req.method==='POST'){
      assertOrigin(req);
      if(!configured)return json(res,503,{error:'Admin setup is not complete. Configure the Render environment first.'});
      const now=Date.now();while(loginAttempts.length&&loginAttempts[0]<now-15*60*1000)loginAttempts.shift();
      if(loginAttempts.length>=8)return json(res,429,{error:'Too many login attempts. Wait 15 minutes.'});
      loginAttempts.push(now);
      const {password}=await bodyJson(req,2048);
      const valid=typeof password==='string'&&password.length<=256&&timingSafeEqual(scryptSync(password,salt,64),hash);
      if(!valid)return json(res,401,{error:'Invalid password.'});
      loginAttempts.length=0;
      const old=session(req);if(old)sessions.delete(old.id);
      for(const [id,s] of sessions)if(s.expiry<now)sessions.delete(id);
      if(sessions.size>=10)sessions.delete(sessions.keys().next().value);
      const id=randomBytes(32).toString('hex'),csrf=randomBytes(24).toString('hex');sessions.set(id,{csrf,expiry:now+SESSION_MS});
      cookie(res,id,SESSION_MS/1000);return json(res,200,{authenticated:true,csrf});
    }
    if(!path.startsWith('/api/admin/'))return json(res,404,{error:'Not found.'});
    const s=auth(req,res,req.method!=='GET');if(!s)return;
    if(path==='/api/admin/logout'&&req.method==='POST'){sessions.delete(s.id);cookie(res,'',0);return json(res,200,{ok:true})}
    if(path==='/api/admin/catalog'&&req.method==='GET')return json(res,200,await catalog(true));
    if(path==='/api/admin/job'&&req.method==='GET')return json(res,200,{job,busy});
    if(path==='/api/admin/redeploy'&&req.method==='POST'&&busy)return json(res,409,{error:'Wait for the active video task to finish.'});
    if(path==='/api/admin/redeploy'&&req.method==='POST'){const started=await triggerDeploy();return json(res,200,{deploymentStarted:started})}
    if(busy)return json(res,409,{error:'Another publishing task is running. Wait and retry.'});
    if(path==='/api/admin/test-storage'&&req.method==='POST'){
      await bodyJson(req,256);
      if(!store)return json(res,503,{error:'Storage is not configured.'});
      if(Date.now()-lastStorageTest<60000)return json(res,429,{error:'Wait one minute before testing storage again.'});
      lastStorageTest=Date.now();busy=true;
      let dir;
      try{
        dir=await mkdtemp(join(tmpdir(),'cch-diagnostic-'));
        const input=join(dir,'input.mp4'),output=join(dir,'output.mp4'),poster=join(dir,'poster.webp');
        await run('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-f','lavfi','-i','color=c=gray:s=160x90:r=24','-t','1','-c:v','libx264','-threads','1','-pix_fmt','yuv420p','-y',input],{timeout:15000});
        await transcode(input,output,poster);
        const result=await store.testStorage(output,poster);
        console.log('Storage diagnostic',result.ok?'passed':'failed',result.checks.map(x=>x.label+':'+x.ok).join(', '),result.cleanup.map(x=>x.type+':'+x.ok).join(', '));
        return json(res,200,result);
      }finally{if(dir)await rm(dir,{recursive:true,force:true}).catch(()=>{});busy=false;}
    }
    if(path==='/api/admin/publish'&&req.method==='POST'){
      busy=true;let dir,handedOff=false;
      try{
        const length=Number(req.headers['content-length']);
        if(!Number.isSafeInteger(length)||length<100||length>LIMITS.inputBytes)return json(res,413,{error:'Video must be 60 MB or smaller.'});
        if(!/^(video\/(mp4|quicktime|webm|x-matroska)|application\/octet-stream)$/.test(req.headers['content-type']??''))return json(res,415,{error:'Choose MP4, MOV or WebM.'});
        let meta;try{meta=metadata(JSON.parse(Buffer.from(String(req.headers['x-video-meta']??''),'base64').toString('utf8')))}catch(e){return json(res,400,{error:e.message})}
        dir=await mkdtemp(join(tmpdir(),'cch-video-'));
        job={id:randomUUID(),title:meta.title,stage:'receiving',receivedBytes:0,totalBytes:length};
        await pipeline(req,limitBytes(LIMITS.inputBytes,receivedBytes=>{job={...job,receivedBytes}}),createWriteStream(join(dir,'input'),{flags:'wx',mode:0o600}));
        setJob('queued',{receivedBytes:length});
        json(res,202,{job});
        handedOff=true;
        // Acknowledge only after the complete file arrives, then work independently of the request.
        setImmediate(()=>processUpload(dir,meta,length));
      }finally{if(!handedOff){if(dir)await rm(dir,{recursive:true,force:true}).catch(()=>{});busy=false;if(job?.stage==='receiving')setJob('failed',{error:'Upload interrupted. Choose the file again.'});}}
      return;
    }
    if(path==='/api/admin/update'&&req.method==='POST'){
      busy=true;try{
        const input=await bodyJson(req);
        // Preserve the previous primary page whenever it remains selected.
        const current=await catalog(true),existing=current.items.find(x=>x.id===input?.id);
        if(!existing)return json(res,404,{error:'Video not found.'});
        let meta;
        try{meta=metadata(Array.isArray(input.services)?{...input,service:existing.service}:input)}
        catch(e){return json(res,400,{error:e.message})}
        const now=new Date().toISOString();
        const textChanged=meta.title!==existing.title||meta.description!==existing.description;
        const item={...existing,...meta,updatedAt:now,contentUpdatedAt:textChanged?now:(existing.contentUpdatedAt??existing.updatedAt)};
        return json(res,200,await safeResponse({...current,items:current.items.map(x=>x.id===item.id?item:x),pageDates:touchServicePages(current.pageDates,[...existing.services,...meta.services],date())}));
      }finally{busy=false}
    }
    if(path==='/api/admin/delete'&&req.method==='POST'){
      busy=true;try{
        const input=await bodyJson(req),current=await catalog(true);
        const existing=current.items.find(x=>x.id===input.id),pending=current.pendingDeletes.find(x=>x.id===input.id);
        if(!existing&&!pending)return json(res,404,{error:'Video not found.'});
        if(input.confirm!==true)return json(res,400,{error:'Permanent deletion requires confirmation.'});
        const record=existing?{id:existing.id,title:existing.title,service:existing.service,services:existing.services}:pending;
        // Remove from the build catalog first, but retain retry information until both assets are confirmed deleted.
        let next=existing?await save({...current,items:current.items.filter(x=>x.id!==input.id),pendingDeletes:[...current.pendingDeletes,record],pageDates:touchServicePages(current.pageDates,record.services,date())}):current;
        let deleted=false;
        try{
          await store.deleteMedia(record.id);
          next=await save({...next,pendingDeletes:next.pendingDeletes.filter(x=>x.id!==record.id)});
          deleted=true;
        }catch{console.warn('Video deletion incomplete; retry cleanup.');}
        const result=await deployResponse(next);
        return json(res,200,{...result,deleted,warning:!deleted?'Removed from the publishing catalog; cloud cleanup is incomplete. Retry cleanup.':result.warning});
      }finally{busy=false}
    }
    return json(res,404,{error:'Not found.'});
  }catch(err){
    console.warn('Video admin request failed',req.method,path.startsWith('/api/admin/')?'admin':path==='/api/build/catalog'?'build':'other',err.name,err.status??500);
    // Never return credentials, stack traces, filesystem paths, or provider payloads.
    if(!res.headersSent&&!res.destroyed)json(res,err.status??500,{error:err.storageStatus?err.message:[400,403,413,415,503].includes(err.status)?err.message:'Processing or publishing failed. Review configuration, storage quota or video format, then retry.'});
    if(!res.destroyed&&res.headersSent&&!res.writableEnded)res.end();
  }
});
server.requestTimeout=300000;server.headersTimeout=15000;server.keepAliveTimeout=5000;
server.listen(Number(env.PORT||10000),'0.0.0.0',()=>console.log('Video admin started; configured:',configured));
