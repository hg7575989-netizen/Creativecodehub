const $=id=>document.getElementById(id);
let csrf='',services={},catalog={items:[],pendingDeletes:[]},editId=null,previewUrl=null,inProgress=false;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function status(message,error=false){$('status').textContent=message;$('status').classList.toggle('error',error);$('status').hidden=false;}
function clearStatus(){$('status').hidden=true}
async function api(path,options={}){
  let response;
  try{response=await fetch(path,{...options,headers:{...(options.headers??{}),...(csrf?{'X-CSRF-Token':csrf}:{})},credentials:'same-origin',cache:'no-store'})}
  catch{throw Object.assign(new Error('Cannot reach the server. Check your connection; the free server may be waking up.'),{temporary:true})}
  let data;try{data=await response.json()}catch{throw Object.assign(new Error('Server returned HTTP '+response.status+'. The free server may be starting or temporarily unavailable. Wait a minute and refresh.'),{temporary:response.status>=500})}
  if(!response.ok){if(response.status===401&&path!='/api/login')showLogin();throw Object.assign(new Error(data.error||'Request failed.'),{temporary:[502,503,504].includes(response.status)})}
  return data;
}
function json(path,value){return api(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(value)})}
function showLogin(){$('dashboard').hidden=true;$('logout').hidden=true;$('login-panel').hidden=false;csrf='';}
function chosenPages(){return [...$('service-options').querySelectorAll('input[type="checkbox"]:checked')].map(el=>el.value);}
function pagesFor(v){return Array.isArray(v.services)&&v.services.length?v.services:[v.service];}
function updatePageCount(){
  const count=chosenPages().length;
  $('selected-pages').textContent=count+' '+(count===1?'page':'pages')+' selected';
  const first=$('service-options').querySelector('input[type="checkbox"]');
  if(first)first.setCustomValidity(count?'':'Select at least one service page.');
}
function setPages(ids){
  const selected=new Set(ids);
  for(const input of $('service-options').querySelectorAll('input[type="checkbox"]'))input.checked=selected.has(input.value);
  updatePageCount();
}
function setup(s){
  services=s.services;
  const options=$('service-options');options.replaceChildren();
  for(const [id,name] of Object.entries(services)){
    const label=document.createElement('label'),input=document.createElement('input'),text=document.createElement('span');
    label.className='service-option';input.type='checkbox';input.name='services';input.value=id;text.textContent=name;
    input.addEventListener('change',updatePageCount);label.append(input,text);options.append(label);
  }
  updatePageCount();$('setup-message').hidden=s.configured;$('login-form').querySelector('button').disabled=!s.configured;
}
async function refresh(){catalog=await api('/api/admin/catalog');render()}
async function showDashboard(){ $('login-panel').hidden=true;$('dashboard').hidden=false;$('logout').hidden=false;await refresh();const state=await api('/api/admin/job');if(state.busy&&state.job)await monitor(state.job.id);}
function button(label,fn,cls=''){const b=document.createElement('button');b.type='button';b.textContent=label;b.className=cls;b.disabled=inProgress;b.addEventListener('click',fn);return b}
function setProgress(label,percent=null,detail=''){
  const bar=$('progress');$('progress-label').textContent=label;$('progress-detail').textContent=detail;
  if(Number.isFinite(percent)){
    const value=Math.min(100,Math.max(0,Math.floor(percent)));bar.value=value;
    $('progress-percent').textContent=value+'%';
    bar.setAttribute('aria-valuetext',value+' percent complete');
  }else{
    bar.removeAttribute('value');bar.removeAttribute('aria-valuetext');$('progress-percent').textContent='In progress';
  }
}
const mb=b=>(b/1048576).toFixed(2)+' MB';
function transferSummary(sent,total){
  if(!Number.isFinite(total)||total<=0)return;
  const received=Math.min(total,Math.max(0,sent)),pct=Math.min(100,Math.floor(received/total*100));
  return {pct,detail:mb(received)+' of '+mb(total)+' sent · '+mb(total-received)+' remaining ('+(100-pct)+'%)'};
}
function markUploaded(total){
  if(!Number.isFinite(total)||total<=0)return;
  $('progress-transfer').hidden=false;$('progress-transfer').textContent='File sent to server: 100% · '+mb(total)+' of '+mb(total);
}
function uploadFile(file,encoded){
  return new Promise((resolve,reject)=>{
    const xhr=new XMLHttpRequest();xhr.open('POST','/api/admin/publish',true);xhr.responseType='json';xhr.timeout=310000;
    xhr.setRequestHeader('Content-Type',file.type||'application/octet-stream');
    xhr.setRequestHeader('X-Video-Meta',encoded);
    if(csrf)xhr.setRequestHeader('X-CSRF-Token',csrf);
    xhr.upload.addEventListener('progress',e=>{
      const p=transferSummary(e.loaded,file.size);
      if(p)setProgress('Uploading original video',p.pct,p.detail);
    });
    xhr.upload.addEventListener('load',()=>{
      const p=transferSummary(file.size,file.size);
      setProgress('Original file sent — waiting for server acceptance',100,p?.detail??'');
      markUploaded(file.size);
    });
    xhr.addEventListener('load',()=>{
      const data=xhr.response;
      if(xhr.status>=200&&xhr.status<300&&data)return resolve(data);
      if(xhr.status===401)showLogin();
      reject(Object.assign(new Error(data?.error||'Server returned HTTP '+xhr.status+'. Check the library before retrying.'),{temporary:xhr.status>=500}));
    });
    for(const type of ['error','abort','timeout'])xhr.addEventListener(type,()=>reject(Object.assign(new Error('Upload connection interrupted. Check your connection and video library before retrying.'),{temporary:true})));
    setProgress('Uploading original video',0,transferSummary(0,file.size)?.detail??'');
    xhr.send(file);
  });
}
function lock(active){
  if(active&&!inProgress){
    setProgress('Preparing…');$('progress-transfer').hidden=true;$('progress-transfer').textContent='';
  }
  inProgress=active;
  for(const el of $('publish-form').querySelectorAll('input,textarea,select,button'))el.disabled=active;
  for(const id of ['cancel-edit','retry-deploy','logout','refresh-library','test-storage'])$(id).disabled=active;
  $('progress-wrap').hidden=!active;
  render();
}
function render(){
  const list=$('library-list');list.replaceChildren();
  const pending=catalog.pendingDeletes??[];
  $('video-count').textContent=catalog.items.length;
  $('pending-count').textContent=pending.length?pending.length+' pending cleanup · 30 total limit':'Up to 30 active videos';
  $('total-size').textContent=(catalog.items.reduce((sum,x)=>sum+x.bytes,0)/1048576).toFixed(1)+' MB';
  $('service-count').textContent=Object.keys(services).length;
  if(!catalog.items.length&&!pending.length){const p=document.createElement('p');p.className='empty';p.textContent='No uploaded videos yet. Your first video will appear here.';list.append(p);return}
  for(const v of [...catalog.items,...pending]){
    const isPending=pending.some(x=>x.id===v.id);
    const row=document.createElement('article');row.className='entry'+(isPending?' pending':'');
    if(!isPending){const pic=document.createElement('img');pic.src=v.posterUrl;pic.alt='';pic.loading='lazy';pic.width=110;pic.height=82;row.append(pic)}
    const details=document.createElement('div'),heading=document.createElement('h3'),info=document.createElement('small'),actions=document.createElement('div'),state=document.createElement('small');
    const placements=pagesFor(v),tags=document.createElement('div');
    tags.className='entry-page-tags';tags.setAttribute('aria-label','Selected service pages');
    for(const id of placements){
      const tag=document.createElement('span');tag.className='page-tag';tag.textContent=services[id]||id;tags.append(tag);
    }
    heading.textContent=v.title;info.textContent=placements.length+' '+(placements.length===1?'page':'pages')+(isPending?'':' · '+v.duration+'s · '+(v.bytes/1048576).toFixed(1)+' MB · '+new Date(v.uploadDate).toLocaleDateString('en-IN'));actions.className='entry-actions';
    state.className='entry-status';state.textContent=isPending?'Cloud cleanup pending — excluded from new website builds':'Saved to publishing catalog';
    if(!isPending){
      const link=document.createElement('a');link.href='https://creativecodehub.co.in/videos/'+v.id+'/';link.target='_blank';link.rel='noopener noreferrer';link.textContent='View after deploy ↗';
      actions.append(link,button('Edit',()=>edit(v)));
    }
    actions.append(button(isPending?'Retry permanent cleanup':'Delete permanently',async()=>{
      if(inProgress)return;
      if(!confirm('Permanently delete "'+v.title+'"? This removes the Cloudinary video and thumbnail, and removes it from all selected website pages and its watch page after the website redeploy. This cannot be undone.'))return;
      lock(true);setProgress('Deleting cloud media and updating the website…');
      try{
        const data=await json('/api/admin/delete',{id:v.id,confirm:true});catalog=data.catalog;
        if(editId===v.id)reset();
        const msg=data.deleted?'Cloudinary video and thumbnail deleted. '+(data.deploymentStarted?'Website deploy started; changes appear after it finishes.':'Website deployment did not start. Use Retry website deploy.'):(data.warning||'Cleanup incomplete; retry from the library.');
        status(msg,!data.deleted||!data.deploymentStarted);
      }catch(e){status(e.message,true);try{await refresh()}catch{}}
      finally{lock(false)}
    },'danger'));
    details.append(heading,info,tags,state,actions);row.append(details);list.append(row)
  }
}
function clearSelection({clearInput=true}={}){
  const video=$('preview');video.pause();video.removeAttribute('src');video.load();video.hidden=true;
  if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl=null}
  if(clearInput)$('file').value='';
  $('file-info').textContent='';$('file-actions').hidden=true;
}
function reset(){
  editId=null;$('publish-form').reset();setPages([]);$('form-title').textContent='New video';$('media-fields').hidden=false;$('file').required=true;$('cancel-edit').hidden=true;$('publish-button').textContent='Optimize & publish';clearSelection();
}
function edit(v){if(inProgress)return;clearSelection();editId=v.id;$('form-title').textContent='Edit video details';$('media-fields').hidden=true;$('file').required=false;$('title').value=v.title;$('description').value=v.description;setPages(pagesFor(v));$('confirmed').checked=false;$('cancel-edit').hidden=false;$('publish-button').textContent='Save changes & deploy';$('title').focus()}
function handle(data){catalog=data.catalog;render();reset();const size=data.optimizedBytes?' Optimized: '+(data.optimizedBytes/1048576).toFixed(1)+' MB.':'';status(data.deploymentStarted?'Saved. Website deployment started; check the live page after it finishes.'+size:(data.warning||'Saved. Use Retry website deploy.')+size,!data.deploymentStarted)}
const stages={queued:'Video received. Starting processing…',checking:'Checking available storage…','preparing-storage':'Preparing Cloudinary storage…',saving:'Saving the publishing catalog…',deploying:'Starting website deployment…'};
function renderJob(j){
  if(j.stage==='receiving'){
    const p=transferSummary(j.receivedBytes??0,j.totalBytes);
    setProgress('Server receiving original video',p?.pct??null,p?.detail??'');
    return;
  }
  markUploaded(j.totalBytes);
  if(j.stage==='optimizing'){
    if(j.processingPhase==='thumbnail')setProgress('Creating WebP thumbnail',null,'MP4 encoding complete. Generating the preview image.');
    else setProgress('Optimizing video',j.processingPercent??null,Number.isFinite(j.processingPercent)?(100-j.processingPercent)+'% of video encoding remaining.':'Preparing the video encoder.');
    return;
  }
  if(j.stage==='uploading'){
    const parts=Number.isInteger(j.uploadedParts)?j.uploadedParts:0;
    setProgress('Uploading optimized media to Cloudinary',null,parts+' of 2 media files confirmed by storage (MP4 and thumbnail).');
    return;
  }
  setProgress(stages[j.stage]||'Processing…',null,j.stage==='deploying'?'Website deployment is being requested; the live site updates when its build succeeds.':'');
}
async function monitor(id){
  lock(true);let misses=0;
  try{
    for(;;){
      let state;
      try{state=await api('/api/admin/job');misses=0}
      catch(err){if(!err.temporary||++misses>12)throw err;setProgress('Reconnecting to the server',null,'Do not upload again yet…');await sleep(5000);continue}
      const j=state.job;
      if(!j||j.id!==id)throw new Error('The server restarted or the task changed. Check the library; retry only if the video is not listed.');
      if(j.stage==='done'){setProgress('Media saved',100,'The website deployment status is shown below.');handle(j.result);return}
      if(j.stage==='failed')throw new Error(j.error);
      renderJob(j);await sleep(2000);
    }
  }catch(e){status(e.message,true);try{await refresh()}catch{}}
  finally{lock(false)}
}
$('login-form').addEventListener('submit',async e=>{e.preventDefault();clearStatus();const b=e.submitter;b.disabled=true;try{const result=await json('/api/login',{password:$('password').value});csrf=result.csrf;$('password').value='';await showDashboard();}catch(err){status(err.message,true)}finally{b.disabled=false}})
$('logout').addEventListener('click',async()=>{try{await json('/api/admin/logout',{});reset();showLogin();clearStatus()}catch(e){status(e.message,true)}})
$('file').addEventListener('change',()=>{
  const f=$('file').files[0];clearSelection({clearInput:false});if(!f)return;
  if(f.size>60*1024*1024){clearSelection();status('File is larger than 60 MB.',true);return}
  previewUrl=URL.createObjectURL(f);$('preview').src=previewUrl;$('preview').hidden=false;$('file-actions').hidden=false;
  $('file-info').textContent=f.name+' ('+(f.size/1048576).toFixed(1)+' MB)';clearStatus();
})
$('preview').addEventListener('loadedmetadata',()=>{
  const v=$('preview');
  if(v.duration>120||v.videoWidth>1920||v.videoHeight>1920||v.videoWidth*v.videoHeight>1920*1080){clearSelection();status('Choose a video up to 120 seconds and Full HD (1080p).',true)}
})
$('change-video').addEventListener('click',()=>{$('file').click()})
$('remove-video').addEventListener('click',()=>{clearSelection();clearStatus();$('file').focus()})
$('cancel-edit').addEventListener('click',reset)
$('select-all-pages').addEventListener('click',()=>setPages(Object.keys(services)));
$('clear-pages').addEventListener('click',()=>setPages([]));
$('publish-form').addEventListener('submit',async e=>{
  e.preventDefault();if(inProgress)return;
  const pages=chosenPages();
  if(!pages.length){updatePageCount();$('service-options').querySelector('input')?.reportValidity();return;}
  const oldPrimary=editId?catalog.items.find(v=>v.id===editId)?.service:null;
  const primary=pages.includes(oldPrimary)?oldPrimary:pages[0];
  const meta={title:$('title').value,description:$('description').value,service:primary,services:[primary,...pages.filter(id=>id!==primary)]},file=$('file').files[0];
  lock(true);clearStatus();setProgress(editId?'Saving changes…':'Preparing upload…');
  try{
    if(editId){handle(await json('/api/admin/update',{...meta,id:editId}));return}
    if(!file)throw new Error('Choose a video.');
    const encoded=btoa(Array.from(new TextEncoder().encode(JSON.stringify(meta)),n=>String.fromCharCode(n)).join(''));
    let result;
    try{result=await uploadFile(file,encoded)}
    catch(err){
      if(!err.temporary)throw err;
      // The response might have been lost after acceptance. Check state before allowing another upload.
      const state=await api('/api/admin/job');
      if(state.busy&&state.job?.title===meta.title){await monitor(state.job.id);return}
      throw err;
    }
    await monitor(result.job.id);
  }catch(err){status(err.message,true);try{await refresh()}catch{}}
  finally{lock(false)}
});
$('test-storage').addEventListener('click',async()=>{
  if(inProgress)return;
  lock(true);setProgress('Testing Cloudinary',null,'Testing a tiny synthetic video, thumbnail and JSON record. Nothing will be published.');clearStatus();
  try{
    const result=await json('/api/admin/test-storage',{});
    const summary=result.checks.map(x=>x.label+': '+(x.ok?'passed':x.error)).join(' · ');
    const cleanup=result.cleanup.every(x=>x.ok)?'All test assets removed.':'Some diagnostic assets could not be removed. Diagnostic ID: '+result.diagnosticId;
    status((result.ok?'Storage ready. ':'Storage test incomplete. ')+summary+'. '+cleanup,!result.ok);
  }catch(e){status(e.message,true)}
  finally{lock(false)}
});
$('retry-deploy').addEventListener('click',async()=>{if(inProgress)return;lock(true);setProgress('Starting website deployment…');try{const response=await json('/api/admin/redeploy',{});status(response.deploymentStarted?'Deployment started.':'Deployment hook is not configured.',!response.deploymentStarted)}catch(e){status(e.message,true)}finally{lock(false)}})
$('refresh-library').addEventListener('click',async()=>{try{await refresh();const state=await api('/api/admin/job');if(state.busy&&state.job)await monitor(state.job.id);else status('Video library refreshed.')}catch(e){status(e.message,true)}})
try{const state=await api('/api/session');setup(state);if(state.authenticated){csrf=state.csrf;await showDashboard()}else showLogin()}catch(err){status(err.message,true)}
