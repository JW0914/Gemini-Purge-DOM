![Gemini Purge-DOM Banner](Screenshots/Gemini-Purge-DOM_Banner.png)

### Information Directory ###
---
Standalone Manifest V3 Microsoft Edge extension, companion PowerShell launcher, chat recovery exporter, and AI continuity templates built specifically for **long, heavy AI coding sessions** on [Google Gemini][1] _(1,000–5,000+ line scripts, repeated code uploads/outputs, and multi-MB screenshots that otherwise accumulate tens of thousands of **DOM** [**D**ocument **O**bject **M**odel] nodes, stall the browser, and trigger frequent chat compactions)_.

- **100% Local Execution:** Runs strictly on `https://gemini.google.com/*` with zero external network requests, zero telemetry, and zero extra browser `permissions` or `host_permissions`
- **Non-Destructive:** Only prunes local browser DOM nodes — chat history on Google's servers is untouched _(press <kbd>F5</kbd> anytime to reload full chat history)_

---

###### [Extension](Extension) ######
- Standalone Manifest V3 Microsoft Edge extension (`v2.3.2`: `manifest.json`, `Purge-DOM.js`, and `icons/`)
  - Injects into `https://gemini.google.com/*` in `"world": "MAIN"` (`run_at: "document_idle"`, `all_frames: false`) — no userscript manager required
  - Applies CSS containment (`contain: content`, `content-visibility: auto`) and scopes animation/transition suppression (`0.001ms`) strictly to chat-turn elements
  - Auto-purges older conversation turns once total DOM nodes reach `10,000` while preserving the most recent replies and paired user prompts
  - Renders a subtle, TrustedTypes-safe bottom-right HUD pill showing live DOM node count, **`GC: ON`** / **`GC: OFF`** status, and **Purge** / **Pause** / **Export** controls <br><br>

###### [Scripts](Scripts) ######
- [`Launch-GeminiEdge.ps1`](Scripts/Launch-GeminiEdge.ps1)
  - Launches Microsoft Edge with an `8 GB` V8 heap (`--max-old-space-size=8192`), `--expose-gc` _(required for `GC: ON`)_, and anti-throttling flags in an isolated profile (`%LocalAppData%\EdgeGeminiProfile`) alongside your normal Edge windows
  - Supports Windows PowerShell 5.1 and PowerShell 7 (`pwsh`)
- [`Chat-Recover.js`](Scripts/Chat-Recover.js)
  - Standalone DevTools version of the HUD's built-in **Export** button for scroll-loading and exporting Gemini chat turns to a local UTF-8 `.txt` file, then automatically purging the bloated DOM <br><br>

###### [Templates](Templates) ######
- [`AI-Chat-Starter-Overview-Template.txt`](Templates/AI-Chat-Starter-Overview-Template.txt)
  - Enforceable AI specification template _(written for the AI to parse, not for end users to read manually)_ that prevents lost rules, regressions, and broken patches across chat compactions
- [`patch-scripts_template.py`](Templates/patch-scripts_template.py)
  - Atomic Python patch script template with `count == 1` pre-flight validation, anti-compaction Overview guard, and optional `--no-gpg-sign` local Git snapshots

---

## Screenshots ##
_Click any preview to view the full `1280 × 800` screenshot._

**Active HUD — Healthy (`GC: ON`)**
[![Active HUD showing 1,480 / 10k DOM nodes and GC: ON](Screenshots/Gemini-Purge-DOM_Strip-1.png)](Screenshots/Gemini-Purge-DOM_Screenshot-1.png)

**Approaching 10k Auto-Purge Threshold**
[![Amber HUD indicator at 9,963 / 10k DOM nodes](Screenshots/Gemini-Purge-DOM_Strip-3.png)](Screenshots/Gemini-Purge-DOM_Screenshot-3.png)

**Resting HUD (Low-Opacity Mode)**
[![Subtle low-opacity resting HUD pill](Screenshots/Gemini-Purge-DOM_Strip-4.png)](Screenshots/Gemini-Purge-DOM_Screenshot-4.png)

**One-Click Chat Export Prompt**
[![Export modal prompting for optional cutoff string](Screenshots/Gemini-Purge-DOM_Strip-2.png)](Screenshots/Gemini-Purge-DOM_Screenshot-2.png)

---

## Installation & Setup ##

### 1. Install the Extension ###
- **Microsoft Edge Add-ons _(Recommended)_:**
  1. Open the [Gemini Purge-DOM][2] listing in Microsoft Edge and click **Get**
  2. Open [Google Gemini][1] — the compact status HUD appears in the bottom-right corner <br><br>
- **Manual / Unpacked _(Optional)_:**
  1. Clone or download this repository
  2. Navigate to `edge://extensions` → toggle **Developer mode** ON
  3. Click **Load unpacked** → select the [`Extension`](Extension) folder

### 2. Enable `GC: ON` via `Launch-GeminiEdge.ps1` _(Required for Full Memory Reclamation)_ ###
- **WHAT TO DO:**
  1. Register the `EdgeGemini` terminal alias once _(adds a single `Set-Alias` line to `$PROFILE.CurrentUserAllHosts` after `[Y/N]` confirmation)_:
     ```pwsh
     # Register EdgeGemini alias:
       .\Scripts\Launch-GeminiEdge.ps1 -Install

     # Remove EdgeGemini alias:
       .\Scripts\Launch-GeminiEdge.ps1 -Uninstall
     ```
  2. Launch Gemini using `EdgeGemini` _(or `.\Scripts\Launch-GeminiEdge.ps1`)_ and verify the bottom-right HUD pill shows a green **`GC: ON`** badge
- **WHY THIS IS NEEDED:**
  - Removing old DOM nodes frees HTML elements, but Chromium's V8 + Blink Oilpan garbage collector can delay reclaiming multi-MB code blocks and pasted screenshots until memory pressure spikes
  - Microsoft Edge only exposes `window.gc()` when started with `--js-flags="--expose-gc"` on a fresh process, and using `%LocalAppData%\EdgeGeminiProfile` ensures those flags take effect without closing your daily Edge windows
- **WHAT IT DOES:**
  - Allocates an `8 GB` V8 heap (`--max-old-space-size=8192`), exposes `window.gc()` so each purge immediately triggers Major GC, and disables background tab/timer throttling

### 3. Edge DevTools & `allow pasting` Unlock _(Optional — Manual Checks & Standalone `Chat-Recover.js`)_ ###
- _Day-to-day users do **not** need DevTools — the HUD displays node count, `GC: ON`, **Purge**, **Pause**, and **Export** directly on the page._
- **WHAT TO DO:**
  1. Open Edge DevTools on [Google Gemini][1] with <kbd>F12</kbd> _(or <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>I</kbd>)_ → click the **Console** tab
  2. If Edge blocks pasting with a self-XSS warning, type `allow pasting` and press <kbd>Enter</kbd> once _(persists for that Edge profile)_
  3. Run manual verification commands directly in Console:
     - `typeof window.gc` — _Must return `"function"` when `GC: ON` is active_
     - `document.querySelectorAll('*').length` — _Returns live DOM node count_
     - `window.__geminiDomPurge.status()` — _Returns `{ active, gcAvailable, domNodes, maxDomNodes, repliesInDom }`_
  4. _Recommended for standalone [`Chat-Recover.js`](Scripts/Chat-Recover.js):_ Open **Sources** → **Snippets** → **+ New snippet** → paste `Chat-Recover.js` once → <kbd>Ctrl</kbd>+<kbd>S</kbd> → run anytime with <kbd>Ctrl</kbd>+<kbd>Enter</kbd>
- **WHY THIS IS NEEDED:**
  - Chromium/Edge blocks pasting JavaScript into the DevTools Console by default on every new profile to protect users from self-XSS scams
- **WHAT IT DOES:**
  - Typing `allow pasting` unlocks pasting inside DevTools for your current Edge profile only, allowing you to inspect `window.gc` or run standalone console scripts

---

## Using the AI Continuity Templates (`Templates/`) ##

- **Why the Overview File Matters:**
  - In long coding chats, AI platforms periodically **compact** earlier turns into a lossy summary. Compaction strips hard technical rules, re-introduces fixed bugs, breaks exact patch anchors, and causes formatting drift.
  - Copy [`Templates/AI-Chat-Starter-Overview-Template.txt`](Templates/AI-Chat-Starter-Overview-Template.txt) into your project's `Overview\` folder, fill in your project details, and upload it at the start of every chat — **and immediately re-upload it whenever the AI flags a compaction warning**.
  - Pair it with [`Templates/patch-scripts_template.py`](Templates/patch-scripts_template.py) so every code patch automatically includes a strictly additive Overview update and version bump in the same atomic commit.

---

## Configuration & Console API ##

- **Editable Defaults ([`Extension/Purge-DOM.js`](Extension/Purge-DOM.js)):**
  - **Line 15:** `keepReplies: 2` — _Guaranteed number of most recent Gemini replies kept in the DOM_
  - **Line 16:** `keepUserPrompts: true` — _Keep the paired user prompt for each kept reply_
  - **Line 17:** `disableAnimations: true` — _Set `false` to keep loading spinners/transitions_
  - **Line 19:** `maxDomNodes: 10000` — _Auto-purge DOM node threshold_
  - **Line 20:** `checkIntervalMs: 3000` — _Polling interval in milliseconds_ <br><br>
- **DevTools Console API (`window.__geminiDomPurge`):**
  - `window.__geminiDomPurge.status()` — _Returns `{ active, gcAvailable, domNodes, maxDomNodes, repliesInDom }`_
  - `window.__geminiDomPurge.runNow()` — _Triggers an immediate manual purge + GC pass_
  - `window.__geminiDomPurge.exportChat(cutoff)` — _Scroll-loads and exports chat turns to a local `.txt` file, then triggers a post-export purge + GC_
  - `window.__geminiDomPurge.stop()` / `.start()` — _Pauses or resumes the auto-purge watcher_
  - `window.__geminiDomPurge.toggleHud()` — _Hides or shows the bottom-right HUD pill_

---
> _Operates strictly on the local browser DOM for `gemini.google.com`. No conversation data is collected, stored externally, or transmitted. Press <kbd>F5</kbd> at any time to restore full chat history from Google's servers._


  [1]: https://gemini.google.com/
  [2]: https://microsoftedge.microsoft.com/addons/detail/gemini-purgedom/obipnokcgogabipjagcgebfbpoabcofn