(function () {
  const config = window.CCH_WHATSAPP_CONFIG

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
})()
