import { createHash } from 'node:crypto';
import { openAsBlob } from 'node:fs';
import { emptyCatalog, validateCatalog, mediaUrl } from './catalog.mjs';

const PREFIX='cch-video-publisher/';
export function cloudStorage(env=process.env) {
  const name=env.CLOUDINARY_CLOUD_NAME, key=env.CLOUDINARY_API_KEY, secret=env.CLOUDINARY_API_SECRET;
  if(!/^[a-zA-Z0-9_-]+$/.test(name??'')||!key||!secret) return null;
  const base='https://api.cloudinary.com/v1_1/'+name;
  const cdn='https://res.cloudinary.com/'+name+'/';
  const credentials='Basic '+Buffer.from(key+':'+secret).toString('base64');
  async function callUpload(type,action,params,file) {
    const data={...params,timestamp:String(Math.floor(Date.now()/1000))};
    const signature=createHash('sha256').update(Object.keys(data).sort().map(k=>k+'='+data[k]).join('&')+secret).digest('hex');
    const form=new FormData();
    for(const [k,v] of Object.entries(data)) form.append(k,v);
    form.append('api_key',key); form.append('signature',signature);
    if(file) form.append('file',file.blob,file.name);
    const response=await fetch(base+'/'+type+'/'+action,{method:'POST',body:form,signal:AbortSignal.timeout(90000),redirect:'error'});
    if(!response.ok) throw new Error('Media storage rejected the request ('+response.status+'). Check quota or configuration.');
    return response.json();
  }
  async function getCatalog() {
    const id=encodeURIComponent(PREFIX+'catalog.json');
    const response=await fetch(base+'/resources/raw/upload/'+id,{headers:{Authorization:credentials},signal:AbortSignal.timeout(15000),redirect:'error'});
    if(response.status===404)return emptyCatalog();
    if(!response.ok)throw new Error('Cannot read the media catalog. Check storage configuration.');
    const asset=await response.json();
    const u=new URL(asset.secure_url);
    if(u.origin!=='https://res.cloudinary.com'||!u.pathname.startsWith('/'+name+'/raw/upload/')||!u.pathname.endsWith('/'+PREFIX+'catalog.json'))throw new Error('Unexpected catalog location.');
    // Read the current version, not a potentially cached unversioned link.
    if(!Number.isSafeInteger(asset.version))throw new Error('Catalog version missing.');
    const current=cdn+'raw/upload/v'+asset.version+'/'+PREFIX+'catalog.json';
    const body=await fetch(current,{signal:AbortSignal.timeout(15000),redirect:'error'});
    if(!body.ok)throw new Error('Published catalog could not be fetched.');
    const content=await body.text();
    if(content.length>256000)throw new Error('Catalog exceeds size limit.');
    return validateCatalog(JSON.parse(content));
  }
  async function saveCatalog(catalog) {
    const data=validateCatalog(catalog);
    await callUpload('raw','upload',{public_id:PREFIX+'catalog.json',overwrite:'true',invalidate:'true',type:'upload'},{blob:new Blob([JSON.stringify(data)],{type:'application/json'}),name:'catalog.json'});
    return data;
  }
  async function uploadMedia(id,videoPath,posterPath) {
    const result=await callUpload('video','upload',{public_id:PREFIX+id,overwrite:'false',type:'upload'},{blob:await openAsBlob(videoPath,{type:'video/mp4'}),name:'video.mp4'});
    const image=await callUpload('image','upload',{public_id:PREFIX+id,overwrite:'false',type:'upload'},{blob:await openAsBlob(posterPath,{type:'image/webp'}),name:'poster.webp'});
    return {videoUrl:mediaUrl(result.secure_url,id,'video'),posterUrl:mediaUrl(image.secure_url,id,'image')};
  }
  return {getCatalog,saveCatalog,uploadMedia};
}

export async function triggerDeploy(env=process.env) {
  const hook=env.RENDER_DEPLOY_HOOK;
  if(!hook)return false;
  const u=new URL(hook);
  if(u.origin!=='https://api.render.com'||!u.pathname.startsWith('/deploy/'))throw new Error('Deployment hook misconfigured.');
  const res=await fetch(u,{method:'POST',signal:AbortSignal.timeout(15000),redirect:'error'});
  if(!res.ok)throw new Error('Catalog saved; automatic deployment could not start. Retry from the dashboard.');
  return true;
}
