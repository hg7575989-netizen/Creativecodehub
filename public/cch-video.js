// No video element, preload, autoplay or media request before an explicit click.
document.querySelectorAll('.cch-video-play').forEach(trigger => {
  const img = trigger.querySelector('img[data-original]');
  if (img) {
    const restore = () => {
      if (img.src !== img.dataset.original) img.src = img.dataset.original;
    };
    img.addEventListener('error', restore, { once: true });
    if (img.complete && !img.naturalWidth) restore();
  }
  if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.addEventListener('click', event => {
    // Allow normal link actions (new tab, etc.) and keep watch URLs accessible.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const card = trigger.closest('.cch-video-card');
    const watchUrl = trigger.getAttribute('href') || card?.querySelector('.cch-video-body a')?.getAttribute('href');
    if (!watchUrl || !trigger.dataset.video || document.querySelector('.cch-video-modal[open]')) return;
    event.preventDefault();
    const title = card.querySelector('h3')?.textContent || 'Creative Code Hub video';
    const description = card.querySelector('.cch-video-body p')?.textContent || '';
    const dialog = document.createElement('dialog');
    dialog.className = 'cch-video-modal';
    dialog.setAttribute('aria-labelledby', 'cch-video-modal-title');
    // Static template only. Catalog text is inserted as textContent, never HTML.
    dialog.innerHTML = '<div class="cch-video-modal-header"><span>Creative Code Hub · Video</span><button class="cch-video-close" type="button" aria-label="Close video">×</button></div><div class="cch-video-modal-content"><div class="cch-video-modal-player"></div><div class="cch-video-modal-info"><h2 id="cch-video-modal-title"></h2><p class="cch-video-modal-meta"></p><p class="cch-video-modal-description"></p><a class="cch-video-modal-link">Open full video page →</a></div></div>';
    dialog.querySelector('h2').textContent = title;
    dialog.querySelector('.cch-video-modal-meta').textContent = trigger.dataset.duration || card.querySelector('.cch-video-time')?.textContent || '';
    dialog.querySelector('.cch-video-modal-description').textContent = description;
    dialog.querySelector('.cch-video-modal-link').href = watchUrl;
    const video = document.createElement('video');
    video.controls = true;
    video.playsInline = true;
    video.preload = 'none';
    video.poster = trigger.dataset.poster;
    if (+trigger.dataset.width > 0 && +trigger.dataset.height > 0) {
      video.width = +trigger.dataset.width;
      video.height = +trigger.dataset.height;
    }
    video.setAttribute('aria-label', title);
    dialog.querySelector('.cch-video-modal-player').append(video);
    const close = dialog.querySelector('.cch-video-close');
    close.addEventListener('click', () => dialog.close());
    // Only a pointer gesture starting and ending outside the dialog dismisses it.
    let outsidePress = false;
    const outside = e => {
      const rect = dialog.getBoundingClientRect();
      return e.target === dialog && (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom);
    };
    dialog.addEventListener('pointerdown', e => { outsidePress = outside(e); });
    dialog.addEventListener('click', e => { if (outsidePress && outside(e)) dialog.close(); outsidePress = false; });
    dialog.addEventListener('close', () => {
      video.pause();
      video.removeAttribute('src');
      video.load();
      dialog.remove();
      document.documentElement.classList.remove('cch-video-modal-open');
      trigger.focus({ preventScroll: true });
    }, { once: true });
    document.body.append(dialog);
    try {
      dialog.showModal();
    } catch {
      dialog.remove();
      window.location.assign(watchUrl);
      return;
    }
    document.documentElement.classList.add('cch-video-modal-open');
    close.focus({ preventScroll: true });
    video.src = trigger.dataset.video;
    video.play().catch(() => { /* Native controls remain available. */ });
  });
});
