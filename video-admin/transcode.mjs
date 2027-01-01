import { spawn } from 'node:child_process';
import { stat } from 'node:fs/promises';
import { LIMITS } from './catalog.mjs';
export function run(program,args,{timeout=600000,maxOutput=128*1024,onStdout}={}) {
  return new Promise((resolve,reject)=>{
    const child=spawn(program,args,{stdio:['ignore','pipe','pipe'],windowsHide:true,env:{PATH:process.env.PATH,LANG:'C'}});
    let out='',err='',done=false;
    const finish=(e,val)=>{if(done)return;done=true;clearTimeout(timer);e?reject(e):resolve(val)};
    const timer=setTimeout(()=>{child.kill('SIGKILL');finish(new Error('Video processing timed out; try a shorter file.'));},timeout);
    child.stdout.on('data',b=>{const chunk=b.toString();if(onStdout)onStdout(chunk);out+=chunk;if(out.length>maxOutput){child.kill('SIGKILL');finish(new Error('Invalid video metadata.'));}});
    child.stderr.on('data',b=>{err=(err+b.toString()).slice(-4096);});
    child.on('error',()=>finish(new Error('Video processor unavailable.')));
    child.on('close',code=>code===0?finish(null,out):finish(new Error('Unsupported or damaged video; export as MP4 and try again.')));
  });
}
const probe=async path=>JSON.parse(await run('ffprobe',['-v','error','-protocol_whitelist','file,pipe','-format_whitelist','mov,matroska,webm','-show_entries','format=duration,format_name:stream=codec_type,codec_name,profile,width,height,pix_fmt,avg_frame_rate,sample_aspect_ratio,field_order,color_range,color_space,color_transfer,color_primaries:stream_side_data=rotation:stream_disposition=attached_pic','-of','json',path],{timeout:12000}));
const frameRate=s=>{
  const match=/^(\d+)\/(\d+)$/.exec(s.avg_frame_rate??'');
  if(!match||Number(match[2])===0)return 0;
  return Number(match[1])/Number(match[2]);
};
const actualVideo=s=>s.codec_type==='video'&&!s.disposition?.attached_pic;
const hdr=s=>['smpte2084','arib-std-b67'].includes(s.color_transfer);
const matrixNames={bt709:'bt709',bt470bg:'bt601',smpte170m:'bt601',fcc:'fcc',smpte240m:'smpte240m',bt2020nc:'bt2020'};
const primaries=new Set(['bt709','bt470m','bt470bg','smpte170m','smpte240m','film','bt2020','smpte428','smpte431','smpte432']);
const transfers=new Set(['bt709','gamma22','gamma28','smpte170m','smpte240m','linear','iec61966-2-1','iec61966-2-4','bt2020-10','bt2020-12']);
function qualityFilters(s) {
  // Source is already constrained to Full HD. Do not shrink good footage.
  const size="scale=w='trunc(iw/2)*2':h='trunc(ih/2)*2':flags=lanczos+accurate_rnd";
  const rate=frameRate(s);
  const cadence=rate>30?',fps=30':'';
  if(hdr(s)) {
    // Convert PQ/HLG to SDR rather than interpreting HDR levels as washed-out SDR.
    const range=s.color_range==='pc'?'full':'limited';
    const gamut=s.color_primaries==='bt709'?'bt709':'bt2020';
    const matrix=s.color_space==='bt709'?'bt709':'bt2020nc';
    return {filter:size+',zscale=pin='+gamut+':tin='+s.color_transfer+':min='+matrix+':rin='+range+':t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=mobius:desat=2,zscale=t=bt709:m=bt709:r=limited,format=yuv420p,setsar=1'+cadence,
      colors:['-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv']};
  }
  // Preserve explicitly tagged SDR matrix, primaries and transfer. Normalize full
  // range to limited range for browser-compatible YUV; never silently relabel it.
  const matrix=Object.hasOwn(matrixNames,s.color_space)?s.color_space:'bt709';
  const m=matrixNames[matrix];
  const range=s.color_range==='pc'||s.pix_fmt?.startsWith('yuvj')?'full':s.color_range==='tv'?'limited':null;
  const rgb=/^(?:rgb|bgr|gbr)/.test(s.pix_fmt??'');
  const p=primaries.has(s.color_primaries)?s.color_primaries:(matrix==='bt2020nc'?'bt2020':matrix==='smpte170m'?'smpte170m':matrix==='bt470bg'?'bt470bg':'bt709');
  const t=transfers.has(s.color_transfer)?s.color_transfer:'bt709';
  return {filter:size+(rgb?'':':in_color_matrix='+m)+':out_color_matrix='+m+(range?':in_range='+range:'')+':out_range=limited,format=yuv420p,setsar=1'+cadence,
    colors:['-colorspace',matrix,'-color_primaries',p,'-color_trc',t,'-color_range','tv']};
}
export async function transcode(input,output,poster,onProgress=()=>{}) {
  const info=await probe(input);
  // Keep the local format/protocol restrictions and metadata limits.
  if(!/(^|,)(mov|mp4|matroska|webm)(,|$)/.test(info.format?.format_name??'')) throw new Error('Use MP4, MOV or WebM video.');
  const stream=info.streams?.find(actualVideo);
  const seconds=Number(info.format?.duration);
  if(!stream || !Number.isFinite(seconds)||seconds<1||seconds>LIMITS.duration||stream.width>1920||stream.height>1920||stream.width*stream.height>1920*1080||stream.width<2||stream.height<2) throw new Error('Video must be 1–120 seconds and no larger than Full HD (1080p).');
  const sourceBytes=(await stat(input)).size,rate=frameRate(stream);
  const rotated=stream.side_data_list?.some(s=>Number(s.rotation)!==0);
  const audio=info.streams?.find(s=>s.codec_type==='audio');
  // Remux already web-compatible AVC without touching a single video frame.
  // Avoid copying oversized, highly unusual, HDR, rotated or interlaced assets.
  const canCopy=stream.codec_name==='h264'&&['yuv420p','yuvj420p'].includes(stream.pix_fmt)&&!hdr(stream)&&
    ['Baseline','Constrained Baseline','Main','High'].includes(stream.profile)&&
    !rotated&&(!stream.sample_aspect_ratio||['1:1','N/A'].includes(stream.sample_aspect_ratio))&&
    (!stream.field_order||['progressive','unknown'].includes(stream.field_order))&&
    rate>0&&rate<=60&&sourceBytes<=LIMITS.outputBytes-512*1024&&sourceBytes*8/seconds<=18000000;
  const audioArgs=audio?.codec_name==='aac'?['-c:a','copy']:['-c:a','aac','-b:a','160k','-ac','2'];
  const base=['-hide_banner','-loglevel','error','-nostdin','-progress','pipe:1','-stats_period','1.5','-protocol_whitelist','file,pipe','-format_whitelist','mov,matroska,webm','-threads','1','-i',input,'-map','0:V:0','-map','0:a:0?','-map_metadata','-1','-map_metadata:s','-1','-map_chapters','-1','-sn','-dn'];
  const end=['-movflags','+faststart','-t',String(LIMITS.duration),'-y',output];
  let fragment='',last=0;
  onProgress({phase:'encoding',percent:0});
  const readProgress=chunk=>{
    fragment+=chunk;const lines=fragment.split(/\r?\n/);fragment=lines.pop()??'';
    for(const line of lines){
      const match=/^out_time_us=(\d+)$/.exec(line);
      if(!match)continue;
      const percent=Math.min(99,Math.max(last,Math.floor(Number(match[1])/1e6/seconds*100)));
      if(percent!==last){last=percent;onProgress({phase:'encoding',percent})}
    }
  };
  const exec=args=>run('ffmpeg',[...base,...args,...end],{onStdout:readProgress,maxOutput:256*1024});
  let copied=false;
  if(canCopy){
    try{
      await exec(['-c:v','copy',...audioArgs]);
      copied=(await stat(output)).size<=LIMITS.outputBytes;
    } catch { /* Re-encode if this stream cannot be remuxed into MP4. */ }
  }
  if(!copied){
    fragment='';last=0;onProgress({phase:'encoding',percent:0});
    const {filter,colors}=qualityFilters(stream);
    // Quality-first CRF, with a duration-aware VBV ceiling and room for audio.
    const cap=Math.max(800,Math.min(10000,Math.floor(LIMITS.outputBytes*8/1000/seconds*.88)-192));
    await exec(['-filter_threads','1','-vf',filter,'-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-maxrate',cap+'k','-bufsize',Math.min(cap*2,12000)+'k','-threads','1',...colors,'-c:a','aac','-b:a','160k','-ac','2']);
  }
  onProgress({phase:'encoding',percent:100});
  const properties=await probe(output);
  const v=properties.streams?.find(actualVideo);
  const bytes=(await stat(output)).size;
  if(bytes>LIMITS.outputBytes||!v||v.width>1920||v.height>1920||v.width*v.height>1920*1080) throw new Error('Optimized video exceeded the 50 MB / Full HD limit; use a shorter clip.');
  const duration=Math.ceil(Number(properties.format.duration));
  if(!Number.isFinite(duration)||duration<1||duration>LIMITS.duration) throw new Error('Invalid optimized video duration.');
  onProgress({phase:'thumbnail',percent:100});
  await run('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-protocol_whitelist','file,pipe','-ss',String(Math.min(1,seconds/3)),'-i',output,'-frames:v','1','-threads','1','-vf','scale=640:-2:force_original_aspect_ratio=decrease:flags=lanczos','-c:v','libwebp','-quality','85','-y',poster],{timeout:20000});
  return {duration,width:v.width,height:v.height,bytes};
}
