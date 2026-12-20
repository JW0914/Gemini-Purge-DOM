//=============================================================================
//   Gemini Purge-DOM | Chat-Recover.js (v1.1.0)
//   Scope    - Scroll-loads and exports Google Gemini chat turns to a .txt file
//   Usage    - Run via Edge DevTools Snippet (Sources -> Snippets) or Console
//   Requires - Active https://gemini.google.com/ chat tab (no dependencies)
//   Notes    - Prompts for an optional Overview cutoff string, pauses Purge-DOM
//              while scroll-loading, downloads a UTF-8 .txt export, and triggers
//              window.__geminiDomPurge.runNow() afterward to reclaim DOM memory
//=============================================================================

(async () => {
  'use strict';

  // Prompt for an optional cutoff phrase (Cancel aborts; blank exports all loaded turns):
  const rawTarget = prompt(
    'Enter cutoff string from your Overview file (leave blank to export all loaded turns, or Cancel to abort):'
  );
  if (rawTarget === null) return;
  const TARGET = rawTarget.trim();

  // Tune scroll-loading limits and IntersectionObserver retry thresholds:
  const MAX_SCROLLS = 120;
  const DELAY_MS = 1000;
  const MAX_STALE = 8;

  // Pause Gemini Purge-DOM watcher during scroll-load so it does not prune while scrolling:
  const purgeApi = window.__geminiDomPurge;
  const wasPurgeActive = Boolean(
    purgeApi && typeof purgeApi.status === 'function' && purgeApi.status().active
  );
  if (wasPurgeActive && typeof purgeApi.stop === 'function') {
    purgeApi.stop(true);
  }

  // Query all currently rendered user prompts and Gemini responses:
  const getTurns = () => [...document.querySelectorAll('user-query, model-response')];
  const getText = (el) => (el.innerText || el.textContent || '').trim();

  // Walk up from an actual message node so we never grab the sidebar scroller:
  const findChatScroller = () => {
    let el = getTurns()[0]?.parentElement;
    while (el && el !== document.body) {
      const oy = getComputedStyle(el).overflowY;
      if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 50) {
        return el;
      }
      el = el.parentElement;
    }
    return document.scrollingElement;
  };

  try {

    // Locate the main conversation scroll container and log it for transparency:
    const scroller = findChatScroller();
    console.log('[Chat-Recover] Chat scroller:', scroller.tagName, scroller.className || '(no class)');

    // Scroll upward in steps until the cutoff string appears or history stops loading:
    let lastCount = -1;
    let stale = 0;

    for (let i = 0; i < MAX_SCROLLS; i++) {
      const turns = getTurns();
      if (TARGET && turns.some((t) => getText(t).includes(TARGET))) {
        console.log(`[Chat-Recover] Found "${TARGET}" after ${i} scroll(s) (${turns.length} turns loaded).`);
        break;
      }

      if (turns.length === lastCount) {
        stale++;
        if (stale >= MAX_STALE) {
          console.log(`[Chat-Recover] Stopped loading at ${turns.length} turns.`);
          break;
        }

        // Nudge downward briefly then back to top so IntersectionObserver re-fires:
        scroller.scrollTop = 120;
        await new Promise((r) => setTimeout(r, 150));
      } else {
        stale = 0;
        lastCount = turns.length;
        console.log(`[Chat-Recover] Loaded ${turns.length} turns...`);
      }

      if (turns[0]) turns[0].scrollIntoView({ block: 'start' });
      scroller.scrollTop = 0;
      scroller.dispatchEvent(new Event('scroll'));
      await new Promise((r) => setTimeout(r, DELAY_MS));
    }

    // Slice from the matching cutoff turn to the end of the loaded conversation:
    const allTurns = getTurns();
    const startIdx = TARGET ? allTurns.findIndex((t) => getText(t).includes(TARGET)) : 0;
    const slice = startIdx >= 0 ? allTurns.slice(startIdx) : allTurns;

    // Format each turn with a clear role header for easy AI ingestion:
    const output = slice
      .map((el, idx) => {
        const role = el.tagName.toLowerCase() === 'user-query' ? 'USER' : 'MODEL';
        return `=== [${idx + 1}] ${role} ===\n${getText(el)}`;
      })
      .join('\n\n');

    // Trigger a local UTF-8 .txt download without touching any external service:
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
    a.download = `Gemini_Export_${stamp}.txt`;
    a.click();

    console.log(
      TARGET && startIdx >= 0
        ? `[Chat-Recover] Exported ${slice.length} turns starting at match #${startIdx + 1}.`
        : `[Chat-Recover] Exported ${slice.length} loaded turns.`
    );

    // Wait briefly for Edge to hand the Blob off to Downloads, then purge bloated DOM + run GC:
    await new Promise((r) => setTimeout(r, 1000));
    URL.revokeObjectURL(url);

    if (purgeApi && typeof purgeApi.runNow === 'function') {
      console.log('[Chat-Recover] Triggering post-export Purge-DOM...');
      purgeApi.runNow();
    } else {
      console.log('[Chat-Recover] Post-export purge skipped (Gemini Purge-DOM extension not detected).');
    }
  } finally {

    // Restore the Purge-DOM auto-purge watcher if it was active before export:
    if (wasPurgeActive && typeof purgeApi.start === 'function') {
      purgeApi.start();
    }
  }
})();