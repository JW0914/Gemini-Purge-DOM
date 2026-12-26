### Information Directory ###
---
###### [manifest.json](manifest.json) ######
- **Manifest V3 extension manifest**
  - Requires no additional `permissions` or `host_permissions`
  - Scoped strictly to `https://gemini.google.com/*`:
    - `run_at: "document_idle"`
    - `all_frames: false`
    - `world: "MAIN"` <br><br>

###### [Purge-DOM.js](Purge-DOM.js) ######
- **Core content script injected into `gemini.google.com`:** <br><br>
  - **CSS Containment:** <br> Applies to conversation turns and code blocks:
    - `contain: content`
    - `content-visibility: auto` <br><br>
  - **Auto-Purge:**
    - Polls DOM node count every `3000 ms`
    - Prunes older turns at `>= 10,000` nodes
    - Keeps the last `2` replies and paired prompts <br><br>
  - **Major GC:** <br> Invokes `window.gc()` after pruning <br>_(if Edge is launched with `--expose-gc`; skipped gracefully otherwise)_ <br><br>
  - **One-Click Chat Export & Hotkeys:** <br> Built-in HUD buttons **`Purge`** (`Alt+Shift+P`) and **`Export`** (`Alt+Shift+E`):
    - Pauses auto-purge
    - Scroll-loads history to an optional Overview cutoff phrase <br> _(can skip newest turn if phrase matches Gemini's latest reply)_
    - Exports the conversation to: <br> `Downloads\Gemini_Chat_Export_<date>-<time>.txt`
    - Automatically triggers a post-export DOM purge + GC
    - Resumes the watcher <br><br>
  - **TrustedTypes-Safe HUD:** <br> Built strictly with `document.createElement` and `textContent` _(no `innerHTML`)_ <br><br>

###### [icons](icons) ######
- Transparent anti-aliased PNG extension icons (`16`, `32`, `48`, `128` px)
