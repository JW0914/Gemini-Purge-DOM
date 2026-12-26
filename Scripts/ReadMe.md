### Information Directory ###
---
###### [Launch-GeminiEdge.ps1](Launch-GeminiEdge.ps1) ######
Launches a new isolated profile within a separate Edge instance having V8 heap, garbage collection, and anti-throttling flags.
```powershell
# Registers or removes the 'GeminiEdge' and 'GE' aliases in $PROFILE.CurrentUserAllHosts
# Explicit [Y/N] confirmation and Authenticode signature detection
  Launch-GeminiEdge.ps1 -Install
  Launch-GeminiEdge.ps1 -Uninstall
```
<br>

  - **Default Parameters:**
    ```powershell
    # Sets V8 old-space heap limit to 8 GB:
      MaxOldSpaceMB = 8192

    # Isolated "%LocalAppData%\EdgeGeminiProfile" alongside main Edge browser:
      UseDefaultProfile = $false
    ```
    <br>
  - **Edge Launch Flags Applied:**
    ```ini
    # Raises the V8 JavaScript heap limit to 8 GB (`8192` MB) and exposes `gc()` for manual garbage collection:
      --js-flags="--max-old-space-size=8192 --expose-gc"

    # Prevents Edge from lowering CPU priority for backgrounded tab renderer processes:
      --disable-renderer-backgrounding

    # Stops Edge from throttling JavaScript timers (setTimeout / setInterval) in background tabs:
      --disable-background-timer-throttling

    # Keeps windows that are covered by other windows from being treated as backgrounded:
      --disable-backgrounding-occluded-windows

    # Skips the initial welcome and setup prompts when launching a fresh profile:
      --no-first-run

    # Suppresses the prompt asking to set Edge as the default browser:
      --no-default-browser-check
    ```
    <br>
  - **To use main Edge profile:** _(not recommended)_
    1. **Close Edge:** 3-Dot Menu **⟶** _Close Microsoft Edge_
    2. **Ensure Edge is fully exited:**
       ```powershell
        Stop-Process -Name msedge -Force -ErrorAction SilentlyContinue
        ```
        <br>
    3. **Launch with `-UseDefaultProfile`:**
       ```powershell
       # !!NOT RECOMMENDED!! Use existing Edge Profile
       #-----------------------------------------------------------

       # Either installed alias: GeminiEdge  ||  GE
         GeminiEdge -UseDefaultProfile

         GE -UseDefaultProfile

       # If not installed as an alias:
         .\Launch-GeminiEdge.ps1 -UseDefaultProfile
       ```
       <br>

###### [Chat-Recover.js](Chat-Recover.js) ######
_(All functionality is built directly into the extension's bottom-right HUD **`Export`** button.)_

  - **Standalone DevTools Snippet / Console script that:**
    - Triggers a post-export DOM purge + GC when Gemini Purge-DOM is active
    - Scroll-loads Gemini conversation history up to an optional _cutoff phrase_
    - Returns the first match in ascending order from the most current response
    - Exports all matching turns to: <br> _`Downloads\Gemini_Chat_Export_<date>-<time>.txt`_ <br><br>
    - The _cutoff phrase_ can be anything, but should be something unique:
      - Portion of a sentence unlikely to occur elsewhere
      - Part of a last Overview patch
      - Version numbers, etc. <br><br>

  - **To use, import into Edge:**
    1. **Open DevTools:** <kbd>F12</kbd> **⟶** <kbd>CTRL</kbd>+<kbd>SHIFT</kbd>+<kbd>P</kbd>
    2. **Type:** `Snippets` **⟶** <kbd>ENTER</kbd>
    3. **+ New snippet** **⟶** **Name:** `CHAT-RECOVER`
    4. **Editor:** Copy/Paste contents of `Chat-Recover.js`
    5. **Save:** <kbd>CTRL</kbd>+<kbd>S</kbd>
    6. **Execute:** <kbd>CTRL</kbd>+<kbd>SHIFT</kbd>+<kbd>P</kbd> **⟶** <kbd>BACKSPACE</kbd> **⟶** `!CHAT-RECOVER` **⟶** <kbd>ENTER</kbd>
---
  - **If not remembering what to search for:**
    1. Ask Gemini for the first reply it has in its active context window.
    2. Copy a unique phrase from Gemini's answer then:
       1. <kbd>CTRL</kbd>+<kbd>SHIFT</kbd>+<kbd>P</kbd> **⟶** <kbd>BACKSPACE</kbd> **⟶** `!CHAT-RECOVER` **⟶** <kbd>ENTER</kbd>
       2. Paste the phrase selected
       3. When prompted that the phrase matched the newest turn **⟶** **OK**
          - Ignores that newest turn and keeps scrolling to the original reply
