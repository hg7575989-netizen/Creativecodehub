// Load video bytes only in direct response to an explicit play action.
document.querySelectorAll('.cch-video-play').forEach(button=>{
  button.addEventListener('click',()=>{
    const video=document.createElement('video');
    video.controls=true;video.playsInline=true;video.preload='none';video.poster=button.dataset.poster;video.src=button.dataset.video;
    video.setAttribute('aria-label',button.getAttribute('aria-label'));
    button.replaceWith(video);video.focus();video.play().catch(()=>{});
  },{once:true});
});
