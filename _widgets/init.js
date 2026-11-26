/**
 * Legacy embed loader (init(apiKey)).
 * Iframe sizes follow widget postMessage (same rules as webchat.js).
 */

const VMIX_ORIGIN = 'https://vmix.chatmix.com.br'
// Servido via CDN (jsDelivr) o src não aponta pro servidor Chatmix; usa este no lugar
const CDN_FALLBACK_ORIGIN = 'https://srv2.chatmix.com.br'

function resolveApiOrigin (widgetOrigin) {
  if (/^https?:\/\/localhost(:\d+)?$/i.test(widgetOrigin)) {
    return VMIX_ORIGIN
  }

  return widgetOrigin
}

function init (apiKey) {
  const DEFAULT_SIZES = {
    closed: { width: 76, height: 76 },
    open: { width: 344, height: 575 }
  }

  // Alinha StandbyWidget (mr-2.5, mb-5) e BoxWidget (mr-3.5, margin-bottom 21px)
  const IFRAME_CHROME = {
    closed: { left: 0, top: 0, right: 10, bottom: 20 },
    open: { left: 14, top: 14, right: 14, bottom: 21 }
  }

  let widgetSizes = DEFAULT_SIZES

  function clampNumber (value, min, max, fallback) {
    const num = Number(value)

    if (!Number.isFinite(num)) {
      return fallback
    }

    return Math.min(max, Math.max(min, Math.round(num)))
  }

  function resolveWidgetSizes (sizes) {
    const raw = sizes && typeof sizes === 'object' ? sizes : {}

    return {
      closed: {
        width: clampNumber(raw.closed?.width, 56, 120, DEFAULT_SIZES.closed.width),
        height: clampNumber(raw.closed?.height, 56, 120, DEFAULT_SIZES.closed.height)
      },
      open: {
        width: clampNumber(raw.open?.width, 280, 500, DEFAULT_SIZES.open.width),
        height: clampNumber(raw.open?.height, 400, 800, DEFAULT_SIZES.open.height)
      }
    }
  }

  function applyIframeSize (iframe, isOpen) {
    const sizes = resolveWidgetSizes(widgetSizes)
    const dim = isOpen ? sizes.open : sizes.closed
    const chrome = isOpen ? IFRAME_CHROME.open : IFRAME_CHROME.closed

    iframe.style.width = `${dim.width + chrome.left + chrome.right}px`
    iframe.style.height = `${dim.height + chrome.top + chrome.bottom}px`
    iframe.style.maxWidth = '90vw'
    iframe.style.maxHeight = '90vh'
  }

  async function handleLoadWidget () {
    //const script = document.querySelector('script[src*="_widgets/init.js"]')
    //const scriptOrigin = script.src.split('/_widgets/init.js')[0]
    //const widgetOrigin = /^https?:\/\/cdn\.jsdelivr\.net\//i.test(scriptOrigin) ? CDN_FALLBACK_ORIGIN : scriptOrigin
    //const apiOrigin = resolveApiOrigin(widgetOrigin)
    const widgetOrigin = 'https://srv2.chatmix.com.br'
    const apiOrigin = widgetOrigin

    const page = `${window.location.origin}${window.location.pathname}`

    const WIDGET_URL = `${widgetOrigin}/_widgets?api_key=${apiKey}&page=${page}&fingerprint=123`

    const config = {
      method: 'get',
      headers: { 'Content-Type': 'application/json' }
    }
    const res = await fetch(`${apiOrigin}/api_v2/api/v1/webchat/exists?token=${apiKey}`, config)

    if (res.status !== 200) {
      console.log('* [chatmix] was not loaded because apikey does not exists')
      return
    }

    const iframe = document.createElement('iframe')
    iframe.src = WIDGET_URL
    iframe.id = 'chatmix-iframe'
    iframe.style.position = 'fixed'
    iframe.style.bottom = '0px'
    iframe.style.right = '0px'
    iframe.style.overflow = 'hidden'
    iframe.style.border = '0px'
    iframe.style.zIndex = '99999'
    applyIframeSize(iframe, false)

    document.body.appendChild(iframe)

    window.addEventListener('message', (event) => {
      if (!event.data.isWidget) return

      if (event.data.sizes) {
        widgetSizes = event.data.sizes
      }

      if (event.data.type === 'config') {
        applyIframeSize(iframe, false)
        return
      }

      if (event.data.isOpen) {
        applyIframeSize(iframe, true)
        return
      }

      applyIframeSize(iframe, false)
    })
  }

  const script = document.createElement('script')
  //.src = '//cdn.jsdelivr.net/npm/@fingerprintjs/fingerprintjs@3/dist/fp.min.js'
  script.src = 'https://unpkg.com/@fingerprintjs/fingerprintjs@3/dist/fp.min.js'
  script.async = 'async'
  script.addEventListener('load', handleLoadWidget)
  document.body.appendChild(script)
}

window.init = init
