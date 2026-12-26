![Gemini Purge-DOM Banner](Screenshots/Gemini-Purge-DOM_Banner.png)

### Information Directory ###
---
Standalone Manifest V3 Microsoft Edge extension, companion PowerShell launcher, chat recovery exporter, and AI continuity templates.
  - **Built specifically for long AI coding sessions on [Gemini][1]:** <br> 1,000–5,000+ line scripts, repeated code uploads/outputs, and multi-MB uploads that otherwise accumulate tens of thousands of **DOM** [**D**ocument **O**bject **M**odel] nodes, stall the browser, and trigger frequent chat compactions.<br><br>
- **100% Local Execution:** <br> Runs strictly on `https://gemini.google.com/*` with no external network requests, no telemetry, and no extra browser `permissions` or `host_permissions`<br><br>
- **Non-Destructive:** <br> Only prunes local browser DOM nodes — chat history on Google's servers remains untouched _(press <kbd>F5</kbd> anytime to reload full chat history)_

---

###### [Extension](Extension) ######
Standalone Manifest V3 Microsoft Edge extension
- **No userscript manager required:** <br> Auto-injects into `https://gemini.google.com/*` via `"world": "MAIN"` (`run_at: "document_idle"`, `all_frames: false`) <br><br>
- **Applies CSS containment:** <br> Scopes animation/transition suppression (`0.001ms`) strictly to chat-turn elements, `contain: content`, and `content-visibility: auto` <br><br>
- **Auto-purges older conversation turns:** <br> Once total DOM nodes reach `10,000`, an auto-purge occurs that preserves the most recent two replies with their paired user prompts _(page refresh restores everything)_ <br><br>
- **Renders a subtle, bottom right HUD pill:** <br> TrustedTypes-safe and shows live DOM node count, **`GC: ON`**/**`OFF`** status, and **`Purge`** (<kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>) / **`Pause`** / **`Export`** (<kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd>) controls <br><br>

###### [Scripts](Scripts) ######
- [`Launch-GeminiEdge.ps1`](Scripts/Launch-GeminiEdge.ps1)
  - Launches separate Edge instance with anti-throttling flags and [Garbage Collection][3] [GC] enabled _(required for `GC: ON`)_ within new isolated profile _`%LocalAppData%\EdgeGeminiProfile`_
  - Enabling GC is highly recommended since it results in immediate garbage cleanup and instantaneous lag relief <br><br>
- [`Chat-Recover.js`](Scripts/Chat-Recover.js)
  - Standalone DevTools version of the HUD's built-in `Export` button for exporting Gemini chat turns to _`Downloads\Gemini_Chat_Export_<date>-<time>.txt`_,  automatically purging the bloated DOM afterwards.<br><br>

###### [Templates](Templates) ######
- [`AI-Chat-Starter-Overview-Template.txt`](Templates/AI-Chat-Starter-Overview-Template.txt)
  - Enforceable AI specification template that prevents lost rules, regressions, and broken patches across chat compactions _(written for the AI to parse, not for end users to read manually)_ <br><br>
- [`patch-scripts_template.py`](Templates/patch-scripts_template.py)
  - Atomic Python patch script template with anti-compaction Overview guard, `count == 1` pre-flight validation, and local `--no-gpg-sign` Git snapshot recording <br><br>

##### Using the AI Continuity Templates #####
- **Why the Overview File Matters:**
  - In all AI chats, AI platforms periodically compact earlier turns into a _lossy_ summary, which strips hard technical rules, re-introduces fixed bugs, breaks exact patch anchors, and causes formatting drift.
    - Without an Overview file for the AI that is continually updated before compactions occur, work **_will_** be lost, code **_will_** get screwed up, scripts **_will_** be buggy and break.
    - While all of this was created for coding sessions, it's applicable to any chat with an AI. Compaction will always occur when a chat reaches an arbitrary size on a server—this is how to protect against it to ensure everything stays as it was.<br><br>
  - Copy [`AI-Chat-Starter-Overview-Template.txt`](Templates/AI-Chat-Starter-Overview-Template.txt) into your project's _`Overview\`_ folder, fill in your project details, and upload it at the start of every chat—**and _immediately_ re-upload it whenever the AI flags a compaction warning**. <br><br>
  - Pair it with [`patch-scripts_template.py`](Templates/patch-scripts_template.py) so every code patch automatically includes a strictly additive Overview update and version bump in the same atomic commit.

---

## Screenshots ##
_Click any preview to view the full `1280 × 800` screenshot._

  - **Active HUD — Healthy (`GC: ON`):**
    [![Active HUD showing 1,480 / 10k DOM nodes and GC: ON](Screenshots/Gemini-Purge-DOM_Strip-1.png)](Screenshots/Gemini-Purge-DOM_Screenshot-1.png) <br><br>

  - **Approaching 10k Auto-Purge Threshold:**
    [![Amber HUD indicator at 9,963 / 10k DOM nodes](Screenshots/Gemini-Purge-DOM_Strip-3.png)](Screenshots/Gemini-Purge-DOM_Screenshot-3.png) <br><br>

- **Resting HUD (Low-Opacity Mode):**
    [![Subtle low-opacity resting HUD pill](Screenshots/Gemini-Purge-DOM_Strip-4.png)](Screenshots/Gemini-Purge-DOM_Screenshot-4.png) <br><br>

- **One-Click Chat Export Prompt:**
  [![Export modal prompting for optional cutoff phrase](Screenshots/Gemini-Purge-DOM_Strip-2.png)](Screenshots/Gemini-Purge-DOM_Screenshot-2.png) <br><br>

---

## Installation & Setup ##

### 1. Install the Extension ###
- **Microsoft Edge Add-ons _(Recommended)_:**
  1. **Open:** [Gemini Purge-DOM][2] Edge Add-Ons **⟶** **Get**
  2. **Open:** [Gemini][1] **⟶** **Bottom-Right Corner:** HUD pill <br><br>
- **Manual / Unpacked _(Optional)_:**
  1. Download `Gemini-Purge-DOM-Edge.zip` from [Releases](../../releases/latest) _(or clone this repository)_
  2. **Navigate to:** `edge://extensions` **⟶** **Toggle On:** Developer Mode
  3. **Click:** Load unpacked **⟶** **Select:** [`Extension`](Extension) <br><br>

### 2. Expose [Garbage Collection][3] (`GC: ON`) ###
**_Required for Full Memory Reclamation_** _(see "Why this is needed" below)_ <br>
  1. **Register `GeminiEdge` and `GE` terminal aliases _once_:** <br> _Adds `Set-Alias` lines to `$PROFILE.CurrentUserAllHosts` after `[Y/N]` confirmation_:
     ```powershell
     # Register GeminiEdge and GE aliases:
     .\Scripts\Launch-GeminiEdge.ps1 -Install

     # Remove GeminiEdge and GE aliases:
     .\Scripts\Launch-GeminiEdge.ps1 -Uninstall
     ```
     <br>
  2. **Launch Gemini:** `GeminiEdge` | `GE` **⟶** **Verify:** HUD shows green **`GC: ON`**
     - **Why this is needed:**
       - Removing old DOM nodes frees HTML elements; however, Chromium's V8 + Blink Oilpan garbage collector can delay reclaiming multi-MB code blocks and uploads until memory pressure spikes.
       - Edge only exposes `window.gc()` when started with `--js-flags="--expose-gc"` on a fresh process, and using _`%LocalAppData%\EdgeGeminiProfile`_ ensures those flags take effect without closing your daily Edge windows. <br><br>
     - **What it does:**
       - Disables background tab/timer throttling, allocates an `8 GB` V8 heap (`--max-old-space-size=8192`), and exposes `window.gc()` so each purge immediately triggers [Major GC][3]. <br><br>

### 3. [Optional] DevTools: `allow pasting` ###
- **_Day-to-day users do not need DevTools:_** <br> HUD displays: **`Node Count`**, **`GC: ON`**, **`Purge`** / **`Pause`** / **`Export`** <br><br>
- **Why `allow pasting` is needed and what it does:**
  - Chromium/Edge blocks pasting JavaScript into the DevTools Console by default on every new profile to protect users from self-XSS scams.
  - Typing `allow pasting` unlocks pasting inside DevTools for your current Edge profile only, allowing you to inspect `window.gc` or run standalone console scripts. <br><br>
- **Manual Checks**
  1. **Open DevTools on [Gemini][1] tab:** <kbd>F12</kbd>
  2. **Tab:** Console **⟶** **Execute:** `allow pasting` **⟶** <kbd>ENTER</kbd>
  3. **Verification Console Commands:**
     ```js
     // Must return "function" when GC: ON
     typeof window.gc

     // Returns: live DOM node count
     document.querySelectorAll('*').length

     // Returns: { active, gcAvailable, domNodes, maxDomNodes, repliesInDom }
     window.__geminiDomPurge.status()
     ```
     <br>
- **Standalone [`Chat-Recover.js`](Scripts/Chat-Recover.js):**
  1. **Open DevTools:** <kbd>F12</kbd> **⟶** <kbd>CTRL</kbd>+<kbd>SHIFT</kbd>+<kbd>P</kbd>
  2. **Type:** `Snippets` **⟶** <kbd>ENTER</kbd>
  3. **+ New snippet** **⟶** **Name:** `CHAT-RECOVER`
  4. **Editor:** Copy/Paste contents of `Chat-Recover.js`
  5. **Save:** <kbd>CTRL</kbd>+<kbd>S</kbd>
  6. **Open DevTools:** <kbd>F12</kbd> **⟶** <kbd>CTRL</kbd>+<kbd>SHIFT</kbd>+<kbd>P</kbd> **⟶** <kbd>BACKSPACE</kbd> **⟶** `!CHAT-RECOVER` **⟶** <kbd>ENTER</kbd> <br><br>

---

## Configuration & Console API ##

- **Editable Defaults** ([`Extension/Purge-DOM.js`](Extension/Purge-DOM.js))**:**
  - **Line 15:** `keepReplies: 2`: <br> _Guaranteed number of most recent Gemini replies kept in the DOM_ <br><br>
  - **Line 16:** `keepUserPrompts: true`: <br> _Keep the paired user prompt for each kept reply_ <br><br>
  - **Line 17:** `disableAnimations: true`: <br> _Set `false` to keep loading spinners/transitions_ <br><br>
  - **Line 19:** `maxDomNodes: 10000`: <br> _Auto-purge DOM node threshold_ <br><br>
  - **Line 20:** `checkIntervalMs: 3000`: <br> _Polling interval in milliseconds_ <br><br>
  - **Line 23:** `enableHotkeys: true`: <br> _Enable <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd> (Export) and <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd> (Purge)_ <br><br><br>
- **DevTools Console API** (`window.__geminiDomPurge`)**:**
  ```js
  // Returns: { active, gcAvailable, domNodes, maxDomNodes, repliesInDom }
  window.__geminiDomPurge.status()

  // Triggers an immediate manual purge + GC pass:
  window.__geminiDomPurge.runNow()

  // Removes the newest N turns from the local DOM (default: 1) + triggers GC:
  window.__geminiDomPurge.purgeLastTurn(1)

  // Scroll-loads and exports chat turns to `Downloads\Gemini_Chat_Export_<date>-<time>.txt`, then triggers a post-export purge + GC:
  // Optional 2nd arg skips the newest N turns when matching the cutoff phrase:
  window.__geminiDomPurge.exportChat(cutoff)
  window.__geminiDomPurge.exportChat(cutoff, { skipLastTurns: 1 })

  // Pauses or resumes the auto-purge watcher:
  window.__geminiDomPurge.stop()
  window.__geminiDomPurge.start()

  // Hides or shows the bottom-right HUD pill
  window.__geminiDomPurge.toggleHud()
  ```
  <br>
---
> _Operates strictly on the local browser DOM for `gemini.google.com`. No conversation data is collected, stored externally, or transmitted. Press <kbd>F5</kbd> at any time to restore full chat history from Google's servers._


  [1]: https://gemini.google.com/
  [2]: https://microsoftedge.microsoft.com/addons/detail/gemini-purgedom/obipnokcgogabipjagcgebfbpoabcofn
  [3]: https://github.com/v8/v8/blob/main/docs/heap/garbage-collection.md
