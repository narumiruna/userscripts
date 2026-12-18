# Auto Clicker

Press **F8** to start or stop repeated left clicks on the element under the mouse.

[Source](auto-clicker.user.js) · [Shared installation instructions](../../README.md#install).

## Usage

1. Install the script and reload the page. It runs on top-level HTTP and HTTPS pages. You can restrict it to specific sites in your userscript manager.
2. Move the mouse over a control that is safe to click repeatedly. Press **F8** once. The script clicks immediately and then about 10 times per second. The top right of the page shows **連點中 · F8 停止**.
3. Press **F8** again or **Esc** to stop. Holding F8 does not toggle repeatedly.

Clicking stops if the element under the mouse changes, becomes disabled, or the page loses focus or becomes hidden. After leaving the page or switching tabs, move the mouse over the target again before pressing F8. The script never resumes automatically.

To change the shortcut or speed in a local copy, edit `TOGGLE_KEY` or `INTERVAL_MS` near the top of the source. For example, `200` ms gives about five clicks per second. Save and reload the page.

## Limits and privacy

- F8 does not start clicking while an input, textarea, select, or editable region has focus, or during text composition.
- The script sends synthetic `mousedown`, `mouseup`, and `click` events. Sites that require trusted input or pointer events may ignore them. The script does not control the desktop, browser controls, or content inside frames.
- Mouse coordinates and the active target stay in page memory. The script does not use browser storage or make network requests. Clicks can still submit forms or trigger other site actions.

## Validation

Vitest runs the installation source in jsdom with simulated input and timers. A local page in headless Chromium verified F8, Esc, mouse coordinates, editing safeguards, and automatic stops when the target changed or the pointer left the page. Userscript-manager integration and individual sites remain unverified.
