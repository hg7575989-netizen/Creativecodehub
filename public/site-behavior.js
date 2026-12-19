(function () {
  const config = window.CCH_WHATSAPP_CONFIG
  let trackingPromise

  function loadTracking() {
    if (trackingPromise) return trackingPromise

    trackingPromise = new Promise((resolve) => {
      const script = document.createElement('script')
      script.async = true
      script.src = 'https://www.googletagmanager.com/gtag/js?id=AW-18075257358'
      script.onload = resolve
      script.onerror = resolve
      document.head.appendChild(script)
    })

    return trackingPromise
  }

  window.CCH_LOAD_TRACKING = loadTracking

  function scheduleTracking() {
    const schedule = window.requestIdleCallback || ((callback) => window.setTimeout(callback, 2500))
    schedule(loadTracking, { timeout: 3000 })
  }

  function whatsappUrl(message) {
    if (!config) return ''
    return `https://wa.me/${config.number}?text=${encodeURIComponent(message || config.defaultMessage)}`
  }

  function hydrateWhatsAppLinks() {
    document.querySelectorAll('[data-whatsapp-message]').forEach((link) => {
      const url = whatsappUrl(link.dataset.whatsappMessage)
      if (url) link.setAttribute('href', url)
    })
  }

  function hydrateSocialLinks() {
    document.querySelectorAll('.cta-banner').forEach((banner) => {
      if (banner.querySelector('.cta-social-links')) return

      const row = document.createElement('div')
      row.className = 'cta-social-links'
      row.setAttribute('aria-label', 'Follow Creative Code Hub')
      row.innerHTML = `
        <span class="cta-social-label">Follow us</span>
        <a class="cta-social-link" href="https://www.instagram.com/creative_codehub?avpt=NjJlZHk4Mmx4cHV0" target="_blank" rel="noopener noreferrer">
          <span class="cta-social-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"></rect><circle cx="12" cy="12" r="4"></circle><circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none"></circle></svg></span>
          <span>Instagram</span>
        </a>
        <a class="cta-social-link" href="https://www.facebook.com/share/1Ch8L4R74Y/" target="_blank" rel="noopener noreferrer">
          <span class="cta-social-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M14.5 8H17V5h-2.5A4.5 4.5 0 0 0 10 9.5V12H7v3h3v4h3v-4h3.2l.5-3H13V9.5c0-.8.7-1.5 1.5-1.5Z"></path></svg></span>
          <span>Facebook</span>
        </a>
      `
      banner.append(row)
    })
  }

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-whatsapp-message], a[href*="wa.me/"]')
    if (!link) return

    if (link.dataset.whatsappMessage) {
      const url = whatsappUrl(link.dataset.whatsappMessage)
      if (url) link.setAttribute('href', url)
    }

    loadTracking()
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'whatsapp_click', {
        event_category: 'engagement',
        event_label: window.location.pathname,
      })
    }
  }, true)

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      hydrateWhatsAppLinks()
      hydrateSocialLinks()
    })
  } else {
    hydrateWhatsAppLinks()
    hydrateSocialLinks()
  }

  if (document.readyState === 'complete') {
    scheduleTracking()
  } else {
    window.addEventListener('load', scheduleTracking, { once: true })
  }
})()
