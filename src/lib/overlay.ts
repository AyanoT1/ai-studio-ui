/**
 * Enables `backdrop-filter: blur(2px)` once a modal overlay's entrance
 * animation has settled (~320ms), avoiding full-viewport backdrop-blur
 * rasterization during the 180–240ms open/close compositor transitions and
 * rapid Ctrl+K command navigation while preserving exact resting blur parity.
 *
 * Uses a DOM dataset guard so Radix `useComposedRefs` re-invoking the callback
 * on parent re-renders never cancels or misses the settle timer.
 */
export function overlayBlurRef(el: HTMLElement | null) {
  if (!el || el.dataset.blurScheduled) return
  el.dataset.blurScheduled = '1'
  window.setTimeout(() => {
    if (el.isConnected && el.getAttribute('data-state') === 'open') {
      el.setAttribute('data-settled', 'true')
    }
  }, 320)
}
