import { Script } from "node:vm"
import { JSDOM } from "jsdom"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import source from "../src/auto-clicker/auto-clicker.user.js?raw"

const script = new Script(source)
let page
let document
let cleanup
let button
let clicks
let keydown

beforeEach(() => {
  vi.useFakeTimers()
  const dom = new JSDOM("<button>Test</button>", {
    runScripts: "outside-only",
    pretendToBeVisual: true,
  })
  page = dom.window
  document = page.document
  button = document.querySelector("button")
  clicks = vi.fn()
  button.addEventListener("click", clicks)
  document.elementFromPoint = vi.fn(() => button)

  // jsdom cannot dispatch trusted input. Supply it directly to the installed listeners.
  const listeners = vi.spyOn(page, "addEventListener")
  cleanup = script.runInContext(dom.getInternalVMContext())
  const move = listeners.mock.calls.find(([type]) => type === "mousemove")[1]
  keydown = listeners.mock.calls.find(([type]) => type === "keydown")[1]
  move({ isTrusted: true, clientX: 25, clientY: 40 })
})

afterEach(() => {
  cleanup()
  page.close()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

function press(options = {}) {
  const event = {
    key: "F8",
    isTrusted: true,
    composedPath: () => [document.body],
    preventDefault: vi.fn(),
    stopImmediatePropagation: vi.fn(),
    ...options,
  }
  keydown(event)
  return event
}

test("matches top-level web pages without requesting manager APIs", () => {
  expect(source).toMatch(/^\/\/ @grant\s+none$/m)
  expect(source).toMatch(/^\/\/ @noframes$/m)
  expect([...source.matchAll(/^\/\/ @match\s+(.+)$/gm)].map((match) => match[1])).toEqual([
    "https://*/*",
    "http://*/*",
  ])
  const url =
    "https://raw.githubusercontent.com/narumiruna/userscripts/main/src/auto-clicker/auto-clicker.user.js"
  for (const field of ["downloadURL", "updateURL"]) {
    expect(source.match(new RegExp(`^// @${field}\\s+(.+)$`, "m"))?.[1]).toBe(url)
  }
})

test("F8 sends a left click immediately, repeats at 100 ms, then stops", () => {
  const sequence = []
  for (const type of ["mousedown", "mouseup", "click"]) {
    button.addEventListener(type, (event) => sequence.push([type, event.button, event.buttons]))
  }
  vi.advanceTimersByTime(500)
  expect(clicks).not.toHaveBeenCalled()
  expect(press().preventDefault).toHaveBeenCalledOnce()
  expect(sequence).toEqual([
    ["mousedown", 0, 1],
    ["mouseup", 0, 0],
    ["click", 0, 0],
  ])
  expect(clicks.mock.calls[0][0]).toMatchObject({ clientX: 25, clientY: 40, bubbles: true })
  expect(document.querySelector("output").style.pointerEvents).toBe("none")
  press({ repeat: true })
  vi.advanceTimersByTime(299)
  expect(clicks).toHaveBeenCalledTimes(3)
  press()
  vi.advanceTimersByTime(500)
  expect(clicks).toHaveBeenCalledTimes(3)
  expect(document.querySelector("output")).toBeNull()
})

test("ignores synthetic input, other shortcuts, held keys and editing", () => {
  page.dispatchEvent(new page.KeyboardEvent("keydown", { key: "F8" }))
  const input = document.createElement("input")
  for (const options of [
    { key: "F7" },
    { shiftKey: true },
    { repeat: true },
    { isComposing: true },
    { composedPath: () => [input] },
  ]) {
    expect(press(options).preventDefault).not.toHaveBeenCalled()
  }
  expect(clicks).not.toHaveBeenCalled()
  press()
  press({ composedPath: () => [input] })
  vi.advanceTimersByTime(300)
  expect(clicks).toHaveBeenCalledOnce()
})

test("skips disabled controls and stops if the target becomes disabled", () => {
  button.disabled = true
  press()
  expect(clicks).not.toHaveBeenCalled()
  button.disabled = false
  press()
  button.disabled = true
  vi.advanceTimersByTime(300)
  expect(clicks).toHaveBeenCalledOnce()
  expect(document.querySelector("output")).toBeNull()
})

test("does not transfer clicks to a different element under the mouse", () => {
  press()
  const other = document.createElement("button")
  document.body.append(other)
  const otherClicks = vi.fn()
  other.addEventListener("click", otherClicks)
  document.elementFromPoint.mockReturnValue(other)
  vi.advanceTimersByTime(300)
  expect(clicks).toHaveBeenCalledOnce()
  expect(otherClicks).not.toHaveBeenCalled()
  expect(vi.getTimerCount()).toBe(0)
})

test.each(["blur", "pagehide", "visibilitychange", "mouseout"])(
  "%s stops clicks and clears the previous mouse position",
  (type) => {
    press()
    const target = type === "visibilitychange" ? document : page
    target.dispatchEvent(new page.Event(type))
    vi.advanceTimersByTime(300)
    press()
    expect(clicks).toHaveBeenCalledOnce()
    expect(vi.getTimerCount()).toBe(0)
  },
)

test("Escape and cleanup both stop the timer", () => {
  press()
  press({ key: "Escape" })
  vi.advanceTimersByTime(300)
  expect(clicks).toHaveBeenCalledOnce()
  press()
  cleanup()
  vi.advanceTimersByTime(300)
  expect(clicks).toHaveBeenCalledTimes(2)
  expect(document.querySelector("output")).toBeNull()
})
