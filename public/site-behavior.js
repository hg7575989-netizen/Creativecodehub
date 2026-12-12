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
    document.addEventListener('DOMContentLoaded', hydrateWhatsAppLinks)
  } else {
    hydrateWhatsAppLinks()
  }

  if (document.readyState === 'complete') {
    scheduleTracking()
  } else {
    window.addEventListener('load', scheduleTracking, { once: true })
  }
})()
