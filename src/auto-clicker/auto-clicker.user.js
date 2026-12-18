// ==UserScript==
// @name         Auto Clicker
// @namespace    userscripts/auto-clicker
// @version      0.1.0
// @description  Press F8 to toggle repeated left clicks on the element under the mouse.
// @match        https://*/*
// @match        http://*/*
// @downloadURL  https://raw.githubusercontent.com/narumiruna/userscripts/main/src/auto-clicker/auto-clicker.user.js
// @updateURL    https://raw.githubusercontent.com/narumiruna/userscripts/main/src/auto-clicker/auto-clicker.user.js
// @run-at       document-idle
// @grant        none
// @noframes
// @license      AGPL-3.0-only
// ==/UserScript==

// @ts-check

;(() => {
  // biome-ignore lint/suspicious/noRedundantUseStrict: Userscript managers run this as a classic script.
  "use strict"

  const TOGGLE_KEY = "F8"
  const INTERVAL_MS = 100
  const controller = new AbortController()
  const { signal } = controller
  const status = document.createElement("output")
  status.lang = "zh-Hant"
  status.textContent = `連點中 · ${TOGGLE_KEY} 停止`
  status.style.cssText = `all: initial; position: fixed; top: 12px; right: 12px; z-index: 2147483647;
    pointer-events: none; padding: 6px 12px; border-radius: 6px; background: #172033;
    color: white; font: 600 14px/1.5 system-ui, sans-serif;`

  /** @type {{clientX: number, clientY: number} | null} */
  let point = null
  let timer = 0

  function stop() {
    window.clearInterval(timer)
    timer = 0
    status.remove()
  }

  function reset() {
    point = null
    stop()
  }

  function targetAtPointer() {
    if (!point || document.hidden || !document.hasFocus()) return null
    const target = document.elementFromPoint(point.clientX, point.clientY)
    if (target?.closest('iframe, :disabled, [aria-disabled="true"], [inert]')) return null
    return target
  }

  /** @param {Element} target */
  function start(target) {
    function click() {
      // Never transfer a running click loop to a different control or an overlay.
      if (!point || targetAtPointer() !== target) return stop()
      const options = {
        ...point,
        view: window,
        button: 0,
        detail: 1,
        bubbles: true,
        cancelable: true,
        composed: true,
      }
      for (const type of ["mousedown", "mouseup", "click"]) {
        if (!timer || !target.isConnected) return stop()
        const buttons = type === "mousedown" ? 1 : 0
        target.dispatchEvent(new MouseEvent(type, { ...options, buttons }))
      }
    }

    document.body.append(status)
    timer = window.setInterval(click, INTERVAL_MS)
    click()
  }

  /** @param {KeyboardEvent} event */
  function onKeyDown(event) {
    if (!event.isTrusted || event.repeat) return
    if (timer && event.key === "Escape") return stop()
    if (event.key !== TOGGLE_KEY) return
    if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return

    if (timer) {
      stop()
    } else {
      if (event.defaultPrevented || event.isComposing) return
      const focus = event.composedPath()[0]
      if (
        focus instanceof HTMLElement &&
        (focus.isContentEditable || focus.matches("input, textarea, select"))
      ) {
        return
      }
      const target = targetAtPointer()
      if (!target) return
      start(target)
    }
    event.preventDefault()
    event.stopImmediatePropagation()
  }

  window.addEventListener(
    "mousemove",
    (event) => {
      if (event.isTrusted) point = { clientX: event.clientX, clientY: event.clientY }
    },
    { capture: true, signal },
  )
  window.addEventListener(
    "mouseout",
    (event) => {
      if (!event.relatedTarget || event.relatedTarget instanceof HTMLIFrameElement) reset()
    },
    { capture: true, signal },
  )
  window.addEventListener("keydown", onKeyDown, { capture: true, signal })
  window.addEventListener("blur", reset, { signal })
  window.addEventListener("pagehide", reset, { signal })
  document.addEventListener("visibilitychange", reset, { signal })

  return () => {
    controller.abort()
    reset()
  }
})()
