const $=id=>document.getElementById(id);
let csrf='',services={},catalog={items:[]},editId=null,previewUrl=null,inProgress=false;
function status(message,error=false){$('status').textContent=message;$('status').classList.toggle('error',error);$('status').hidden=false;}
function clearStatus(){$('status').hidden=true}
async function api(path,options={}){
  const response=await fetch(path,{...options,headers:{...(options.headers??{}),...(csrf?{'X-CSRF-Token':csrf}:{})},credentials:'same-origin'});
  let data;try{data=await response.json()}catch{throw new Error('Server response unavailable; check your connection.')}
  if(!response.ok){if(response.status===401&&path!='/api/login')showLogin();throw new Error(data.error||'Request failed.')}
  return data;
}
function json(path,value){return api(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(value)})}
function showLogin(){$('dashboard').hidden=true;$('logout').hidden=true;$('login-panel').hidden=false;csrf='';}
function setup(s){services=s.services;const select=$('service');for(const [id,label] of Object.entries(services)){const opt=document.createElement('option');opt.value=id;opt.textContent=label;select.append(opt)}$('setup-message').hidden=s.configured;$('login-form').querySelector('button').disabled=!s.configured;}
async function showDashboard(){ $('login-panel').hidden=true;$('dashboard').hidden=false;$('logout').hidden=false;catalog=await api('/api/admin/catalog');render();}
function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',fn);return b}
function render(){
  const list=$('library-list');list.replaceChildren();
  $('video-count').textContent=catalog.items.length;
  $('total-size').textContent=(catalog.items.reduce((sum,x)=>sum+x.bytes,0)/1048576).toFixed(1)+' MB';
  $('service-count').textContent=Object.keys(services).length;
  if(!catalog.items.length){const p=document.createElement('p');p.className='empty';p.textContent='No published videos yet. Your first video will appear here.';list.append(p);return}
  for(const v of catalog.items){
    const row=document.createElement('article');row.className='entry';
    const pic=document.createElement('img');pic.src=v.posterUrl;pic.alt='';pic.loading='lazy';pic.width=110;pic.height=82;
    const details=document.createElement('div'),heading=document.createElement('h3'),info=document.createElement('small'),actions=document.createElement('div');
    heading.textContent=v.title;info.textContent=services[v.service]+' · '+v.duration+'s · '+(v.bytes/1048576).toFixed(1)+' MB';actions.className='entry-actions';
    const link=document.createElement('a');link.href='https://creativecodehub.co.in/videos/'+v.id+'/';link.target='_blank';link.rel='noopener noreferrer';link.textContent='View after deploy ↗';
    actions.append(link,button('Edit',()=>edit(v)),button('Unpublish',async()=>{
      if(inProgress)return;
      if(!confirm('Remove this video from the public website and catalog? The previously published media URL may remain accessible; this is not a permanent media erase.'))return;
      try{inProgress=true;status('Removing video and deploying…');handle(await json('/api/admin/unpublish',{id:v.id}));}catch(e){status(e.message,true)}finally{inProgress=false}
    }));
    details.append(heading,info,actions);row.append(pic,details);list.append(row)
  }
}
function reset(){
  editId=null;$('publish-form').reset();$('form-title').textContent='New video';$('media-fields').hidden=false;$('file').required=true;$('cancel-edit').hidden=true;$('publish-button').textContent='Optimize & publish';$('preview').hidden=true;$('file-info').textContent='';if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl=null;$('preview').removeAttribute('src')}
}
function edit(v){if(inProgress)return;editId=v.id;$('form-title').textContent='Edit video details';$('media-fields').hidden=true;$('file').required=false;$('title').value=v.title;$('description').value=v.description;$('service').value=v.service;$('confirmed').checked=false;$('cancel-edit').hidden=false;$('publish-button').textContent='Save changes & deploy';$('title').focus()}
function handle(data){catalog=data.catalog;render();reset();const size=data.optimizedBytes?' Optimized: '+(data.optimizedBytes/1048576).toFixed(1)+' MB.':'';status(data.deploymentStarted?'Saved. Website deployment started; check the live page after it finishes.'+size:(data.warning||'Saved. Check the static-site deployment before treating it as live.')+size,!data.deploymentStarted)}
$('login-form').addEventListener('submit',async e=>{e.preventDefault();clearStatus();const b=e.submitter;b.disabled=true;try{const result=await json('/api/login',{password:$('password').value});csrf=result.csrf;$('password').value='';await showDashboard();}catch(err){status(err.message,true)}finally{b.disabled=false}})
$('logout').addEventListener('click',async()=>{try{await json('/api/admin/logout',{});reset();showLogin();clearStatus()}catch(e){status(e.message,true)}})
$('file').addEventListener('change',()=>{
  if(previewUrl)URL.revokeObjectURL(previewUrl);const f=$('file').files[0];if(!f){$('preview').hidden=true;return}
  if(f.size>60*1024*1024){$('file').value='';$('preview').hidden=true;status('File is larger than 60 MB.',true);return}
  previewUrl=URL.createObjectURL(f);$('preview').src=previewUrl;$('preview').hidden=false;
  $('file-info').textContent=f.name+' ('+(f.size/1048576).toFixed(1)+' MB)';
})
$('preview').addEventListener('loadedmetadata',()=>{if($('preview').duration>120){status('Video must be 120 seconds or less.',true);$('file').value='';$('preview').hidden=true}})
$('cancel-edit').addEventListener('click',reset)
$('publish-form').addEventListener('submit',async e=>{
  e.preventDefault();if(inProgress)return;inProgress=true;
  const b=$('publish-button');b.disabled=true;$('progress').hidden=false;
  const meta={title:$('title').value,description:$('description').value,service:$('service').value};
  try{
    status(editId?'Saving changes…':'Uploading and optimizing. Keep this tab open; processing may take a few minutes.');
    let data;
    if(editId)data=await json('/api/admin/update',{...meta,id:editId});
    else{
      const file=$('file').files[0];if(!file)throw new Error('Choose a video.');
      const encoded=btoa(Array.from(new TextEncoder().encode(JSON.stringify(meta)),n=>String.fromCharCode(n)).join(''));
      data=await api('/api/admin/publish',{method:'POST',headers:{'Content-Type':file.type||'application/octet-stream','X-Video-Meta':encoded},body:file});
    }
    handle(data)
  }catch(err){status(err.message,true)}finally{inProgress=false;b.disabled=false;$('progress').hidden=true}
});
$('retry-deploy').addEventListener('click',async()=>{try{const response=await json('/api/admin/redeploy',{});status(response.deploymentStarted?'Deployment started.':'Deployment hook is not configured.',!response.deploymentStarted)}catch(e){status(e.message,true)}})
try{const state=await api('/api/session');setup(state);if(state.authenticated){csrf=state.csrf;await showDashboard()}else showLogin()}catch(err){status(err.message,true)}
