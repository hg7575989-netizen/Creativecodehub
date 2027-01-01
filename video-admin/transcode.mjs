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
const probe=async path=>JSON.parse(await run('ffprobe',['-v','error','-protocol_whitelist','file,pipe','-format_whitelist','mov,matroska,webm','-show_entries','format=duration,format_name:stream=codec_type,width,height:stream_disposition=attached_pic','-of','json',path],{timeout:12000}));
export async function transcode(input,output,poster,onProgress=()=>{}) {
  const info=await probe(input);
  // A tightly constrained set of local container formats. No playlists, remote URLs, or document types.
  if(!/(^|,)(mov|mp4|matroska|webm)(,|$)/.test(info.format?.format_name??'')) throw new Error('Use MP4, MOV or WebM video.');
  const stream=info.streams?.find(s=>s.codec_type==='video'&&!s.disposition?.attached_pic);
  const seconds=Number(info.format?.duration);
  if(!stream || !Number.isFinite(seconds)||seconds<1||seconds>LIMITS.duration||stream.width>1920||stream.height>1920||stream.width*stream.height>1920*1080||stream.width<2||stream.height<2) throw new Error('Video must be 1–120 seconds and no larger than Full HD (1080p).');
  // Fit within 1280x720 landscape or 720x1280 portrait, never upscale.
  const filter="scale=w='min(iw,if(gte(iw,ih),1280,720))':h='min(ih,if(gte(iw,ih),720,1280))':force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1,fps=24";
  const bitrate=Math.min(1100,Math.floor((LIMITS.outputBytes*8/1024/seconds)*0.86)-96);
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
  await run('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-progress','pipe:1','-stats_period','1.5','-protocol_whitelist','file,pipe','-format_whitelist','mov,matroska,webm','-threads','1','-i',input,'-map','0:V:0','-map','0:a:0?','-map_metadata','-1','-map_chapters','-1','-sn','-dn','-filter_threads','1','-vf',filter,'-c:v','libx264','-preset','ultrafast','-pix_fmt','yuv420p','-b:v',bitrate+'k','-maxrate',bitrate+'k','-bufsize',bitrate*2+'k','-threads','1','-c:a','aac','-b:a','96k','-ac','2','-movflags','+faststart','-t',String(LIMITS.duration),'-y',output],{onStdout:readProgress,maxOutput:256*1024});
  onProgress({phase:'encoding',percent:100});
  const properties=await probe(output);
  const v=properties.streams.find(s=>s.codec_type==='video');
  const bytes=(await stat(output)).size;
  if(bytes>LIMITS.outputBytes||!v) throw new Error('Optimized video exceeded the size limit; use a shorter clip.');
  const duration=Math.ceil(Number(properties.format.duration));
  if(!Number.isFinite(duration)||duration>LIMITS.duration) throw new Error('Invalid optimized video duration.');
  onProgress({phase:'thumbnail',percent:100});
  await run('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-protocol_whitelist','file,pipe','-ss',String(Math.min(1,seconds/3)),'-i',output,'-frames:v','1','-threads','1','-vf','scale=640:-2:force_original_aspect_ratio=decrease','-c:v','libwebp','-quality','72','-y',poster],{timeout:20000});
  return {duration,width:v.width,height:v.height,bytes};
}
