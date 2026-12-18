# Auto Clicker

Press **F8** to start or stop repeated left clicks on the element under the mouse.

[Source](auto-clicker.user.js) · [Shared installation instructions](../../README.md#install).

## Usage

1. Install the script and reload the page. It runs on top-level HTTP and HTTPS pages. You can restrict it to specific sites in your userscript manager.
2. Move the mouse over a control that is safe to click repeatedly. Press **F8** once. The script presses the left button immediately, holds it for 100 ms, then releases it and waits 100 ms before the next press. This gives about five clicks per second. The top right of the page shows **Auto-clicking · 100 ms hold / 100 ms pause · F8 to stop**.
3. Press **F8** again or **Esc** to stop. If you stop during a press, the script releases the button without sending a `click`. Holding F8 does not toggle repeatedly.

Clicking stops if the element under the mouse changes, becomes disabled, or the page loses focus or becomes hidden. After leaving the page or switching tabs, move the mouse over the target again before pressing F8. The script never resumes automatically.

To change the shortcut or speed in a local copy, edit `TOGGLE_KEY` or `INTERVAL_MS` near the top of the source. `INTERVAL_MS` sets both the hold and the pause. For example, `50` ms gives about ten clicks per second. Save and reload the page.

## Limits and privacy

- F8 does not start clicking while an input, textarea, select, or editable region has focus, or during text composition.
- The script can click controls inside open shadow roots. Moving between controls in the same component stops the loop. For closed shadow roots, the script can target only the host element.
- The script sends a synthetic `mousedown` at the start of each hold, then `mouseup` and `click` at the end. Sites that require trusted input or pointer events may ignore these events. The script does not control the desktop, browser controls, or content inside frames.
- Mouse coordinates and the active target stay in page memory. The script does not use browser storage or make network requests. Clicks can still submit forms or trigger other site actions.

## Validation

Vitest runs the installation source in jsdom and checks both 100 ms intervals with simulated timers. On a local page in headless Chromium, a frame-by-frame check detected the held button during each of five presses. F8, Esc, moving to a different target, and a simulated loss of focus all released the button without sending a `click`. A separate Chromium check confirmed that clicks reached a button inside nested open shadow roots and stopped when the pointer moved to a second button in the same root. Userscript-manager integration and individual sites remain unverified.
