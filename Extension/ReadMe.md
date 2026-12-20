### Information Directory ###
---
###### [manifest.json](manifest.json) ######
- Manifest V3 extension manifest (`v2.3.1`)
  - Scoped strictly to `https://gemini.google.com/*` (`run_at: "document_idle"`, `all_frames: false`, `world: "MAIN"`)
  - Requires zero additional `permissions` or `host_permissions`

###### [Purge-DOM.js](Purge-DOM.js) ######
- Core content script injected into `gemini.google.com`
  - **CSS Containment:** Applies `contain: content` and `content-visibility: auto` to conversation turns and code blocks
  - **Auto-Purge:** Polls DOM node count every `3000 ms` and prunes older turns at `>= 10,000` nodes while keeping the last `2` replies and paired prompts
  - **Major GC:** Invokes `window.gc()` after pruning when Edge is launched with `--expose-gc` _(skipped gracefully otherwise)_
  - **One-Click Chat Export:** Built-in HUD **Export** button (`runExport()`) pauses auto-purge, scroll-loads history to an optional Overview cutoff phrase, downloads a UTF-8 `.txt` export, automatically triggers a post-export DOM purge + GC, and resumes the watcher
  - **TrustedTypes-Safe HUD:** Built strictly with `document.createElement` and `textContent` _(zero `innerHTML`)_

###### [icons](icons) ######
- Transparent anti-aliased PNG extension icons (`16`, `32`, `48`, and `128` px)