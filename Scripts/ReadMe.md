### Information Directory ###
---
###### [Launch-GeminiEdge.ps1](Launch-GeminiEdge.ps1) ######
- Launches Microsoft Edge for long Gemini chats with V8 heap, garbage collection, and anti-throttling flags
  - **Default Parameters:**
    - **`-MaxOldSpaceMB 8192`:** Sets V8 old-space heap limit to `8 GB` _(`12288` for `12 GB`, or `0` to omit cap)_
    - **`-UseDefaultProfile`:** Defaults to `$false` _(uses isolated `%LocalAppData%\EdgeGeminiProfile` alongside your main Edge browser; pass `-UseDefaultProfile` to use your main profile after closing all `msedge.exe` processes)_
    - **`-Install` / `-Uninstall`:** Registers or removes the `EdgeGemini` alias in `$PROFILE.CurrentUserAllHosts` with explicit `[Y/N]` confirmation and Authenticode signature detection <br><br>
  - **Launch Flags Applied:**
    - `--js-flags="--max-old-space-size=8192 --expose-gc"`
    - `--disable-renderer-backgrounding`
    - `--disable-background-timer-throttling`
    - `--disable-backgrounding-occluded-windows`
    - `--no-first-run` / `--no-default-browser-check`

###### [Chat-Recover.js](Chat-Recover.js) ######
- Standalone DevTools Snippet / Console script that scroll-loads Google Gemini conversation history up to an optional Overview cutoff string, exports all matching turns to a local UTF-8 `.txt` file, and triggers a post-export DOM purge + GC when Gemini Purge-DOM is active
  - _Note: This functionality is also built directly into the extension's bottom-right HUD **Export** button (`v2.3.0+`, with automatic post-export purge in `v2.3.1+`)._