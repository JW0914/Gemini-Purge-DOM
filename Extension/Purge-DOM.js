//=============================================================================
//   Gemini Purge-DOM | Purge-DOM.js (v2.3.4)
//   Scope    - Standalone MV3 Edge content script for https://gemini.google.com/*
//   Usage    - Loaded via Extension\manifest.json in world: "MAIN" (document_idle)
//   Requires - Microsoft Edge MV3 (pair with Launch-GeminiEdge.ps1 for GC: ON)
//   Notes    - CSS containment, 10k-node auto-purge, window.gc() Major GC,
//              one-click/hotkey chat export, and a TrustedTypes-safe corner HUD
//=============================================================================

(() => {
  'use strict';

  // User-configurable settings
  const CONFIG = {
    keepReplies: 2,                     // Guaranteed number of most recent Gemini replies to keep
    keepUserPrompts: true,              // Also keep the user prompt paired with each kept reply
    disableAnimations: true,            // Set false to keep loading spinners/transitions
    autoPurge: true,                    // Enable automatic purging when DOM node count hits threshold
    maxDomNodes: 10000,                 // Trigger auto-purge when total DOM nodes >= this value
    checkIntervalMs: 3000,              // How often (ms) to check DOM node count & refresh HUD
    runImmediately: true,               // Also run one purge pass immediately on page load
    showHud: true,                      // Show subtle bottom-right HUD badge
    enableHotkeys: true,                // Enable Alt+Shift+E (Export) and Alt+Shift+P (Purge)
    exportMaxScrolls: 120,              // Max scroll-up steps during one-click chat export
    exportDelayMs: 1000,                // Delay (ms) between scroll steps so Gemini loads turns
    exportMaxStale: 8,                  // Consecutive unchanged scroll steps before stopping
    styleId: 'gemini-dom-purge-style',
    hudId: 'gemini-dom-purge-hud'
  };

  // Stop any previously armed watcher in this tab to avoid duplicate timers/HUDs
  if (window.__geminiDomPurge && typeof window.__geminiDomPurge.destroy === 'function') {
    window.__geminiDomPurge.destroy();
  } else if (window.__geminiDomPurge && typeof window.__geminiDomPurge.stop === 'function') {
    window.__geminiDomPurge.stop(true);
  }

  let timerId = null;
  let hudRefs = null;
  let flashTimeout = null;
  let isExporting = false;

  // Check whether Microsoft Edge was launched with --expose-gc (via Launch-GeminiEdge.ps1)
  const isGcAvailable = () => typeof window.gc === 'function';

  // 1. Inject CSS layout/paint containment and HUD styling once (TrustedTypes / CSP safe)
  const ensureStyles = () => {
    if (!document.head || document.getElementById(CONFIG.styleId)) return;
    const style = document.createElement('style');
    style.id = CONFIG.styleId;
    style.textContent = `
      user-query, model-response, .conversation-container, pre, code {
        contain: content !important;
        content-visibility: auto !important;
        contain-intrinsic-size: 1px 500px !important;
      }
      ${CONFIG.disableAnimations ? `
      user-query, user-query *,
      model-response, model-response *,
      .conversation-container, .conversation-container * {
        animation-duration: 0.001ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: 0.001ms !important;
      }` : ''}
      #${CONFIG.hudId} {
        position: fixed;
        right: 16px;
        bottom: 14px;
        z-index: 2147483647;
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 5px 9px;
        border-radius: 999px;
        background: rgba(24, 24, 37, 0.88);
        border: 1px solid rgba(137, 180, 250, 0.28);
        color: #cdd6f4;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 11px;
        line-height: 1;
        opacity: 0.45;
        user-select: none;
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.35);
      }
      #${CONFIG.hudId}:hover {
        opacity: 1;
        border-color: rgba(137, 180, 250, 0.65);
      }
      #${CONFIG.hudId} .gdp-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #a6e3a1;
        flex-shrink: 0;
      }
      #${CONFIG.hudId} .gdp-count {
        white-space: nowrap;
      }
      #${CONFIG.hudId} .gdp-gc {
        white-space: nowrap;
        padding: 2px 6px;
        border-radius: 999px;
        font-size: 10px;
        border: 1px solid transparent;
      }
      #${CONFIG.hudId} .gdp-gc-on {
        color: #a6e3a1;
        background: rgba(166, 227, 161, 0.12);
        border-color: rgba(166, 227, 161, 0.35);
      }
      #${CONFIG.hudId} .gdp-gc-off {
        color: #f9e2af;
        background: rgba(249, 226, 175, 0.12);
        border-color: rgba(249, 226, 175, 0.4);
      }
      #${CONFIG.hudId} .gdp-btn {
        appearance: none;
        border: 1px solid rgba(205, 214, 244, 0.22);
        background: rgba(49, 50, 68, 0.9);
        color: #cdd6f4;
        border-radius: 999px;
        padding: 3px 7px;
        font: inherit;
        cursor: pointer;
      }
      #${CONFIG.hudId} .gdp-btn:hover {
        background: #45475a;
        border-color: rgba(137, 180, 250, 0.7);
      }
      #${CONFIG.hudId} .gdp-btn:disabled {
        opacity: 0.55;
        cursor: wait;
      }
    `;
    document.head.appendChild(style);
  };

  // Format threshold compactly (e.g., 10000 -> 10k)
  const formatLimit = (n) => (n >= 1000 && n % 1000 === 0 ? `${n / 1000}k` : n.toLocaleString());

  // 2. Build or refresh the subtle corner HUD (no innerHTML for TrustedTypes safety)
  const ensureHud = () => {
    if (!CONFIG.showHud || !document.body) return null;
    if (hudRefs && document.body.contains(hudRefs.root)) return hudRefs;

    const existing = document.getElementById(CONFIG.hudId);
    if (existing) existing.remove();

    const root = document.createElement('div');
    root.id = CONFIG.hudId;

    const dot = document.createElement('span');
    dot.className = 'gdp-dot';

    const count = document.createElement('span');
    count.className = 'gdp-count';
    count.title = 'Current DOM nodes / Auto-purge threshold';

    const gcBadge = document.createElement('span');
    gcBadge.className = 'gdp-gc';

    const purgeBtn = document.createElement('button');
    purgeBtn.type = 'button';
    purgeBtn.className = 'gdp-btn';
    purgeBtn.textContent = 'Purge';
    purgeBtn.title = 'Purge older turns now (Alt+Shift+P)';
    purgeBtn.addEventListener('click', () => {
      runPurge('manual');
      purgeBtn.textContent = 'Done';
      if (flashTimeout) window.clearTimeout(flashTimeout);
      flashTimeout = window.setTimeout(() => {
        purgeBtn.textContent = 'Purge';
      }, 900);
    });

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'gdp-btn';
    toggleBtn.title = 'Pause or resume auto-purge watcher';
    toggleBtn.addEventListener('click', () => {
      if (timerId !== null) {
        stopWatcher();
      } else {
        startWatcher();
      }
    });

    const exportBtn = document.createElement('button');
    exportBtn.type = 'button';
    exportBtn.className = 'gdp-btn';
    exportBtn.textContent = 'Export';
    exportBtn.title = 'Scroll-load and export chat turns to a local .txt file (Alt+Shift+E)';
    exportBtn.addEventListener('click', () => {
      runExport();
    });

    root.append(dot, count, gcBadge, purgeBtn, toggleBtn, exportBtn);
    document.body.appendChild(root);

    hudRefs = { root, dot, count, gcBadge, purgeBtn, toggleBtn, exportBtn };
    return hudRefs;
  };

  const updateHud = () => {
    const refs = ensureHud();
    if (!refs) return;

    const nodes = document.getElementsByTagName('*').length;
    const active = timerId !== null;
    const ratio = nodes / CONFIG.maxDomNodes;
    const gcOn = isGcAvailable();

    refs.count.textContent = `${nodes.toLocaleString()} / ${formatLimit(CONFIG.maxDomNodes)}`;
    refs.toggleBtn.textContent = active ? 'Pause' : 'Resume';

    if (gcOn) {
      refs.gcBadge.textContent = 'GC: ON';
      refs.gcBadge.className = 'gdp-gc gdp-gc-on';
      refs.gcBadge.title = 'V8 garbage collection (window.gc) is active (--expose-gc detected)';
    } else {
      refs.gcBadge.textContent = 'GC: OFF';
      refs.gcBadge.className = 'gdp-gc gdp-gc-off';
      refs.gcBadge.title = 'window.gc() is inactive. Launch Edge via Launch-GeminiEdge.ps1 (GeminiEdge / GE) with --expose-gc enabled.';
    }

    if (!active) {
      refs.dot.style.background = '#7f849c'; // Gray (paused)
      refs.dot.title = 'Auto-purge paused';
    } else if (ratio >= 1) {
      refs.dot.style.background = '#f38ba8'; // Red (at/above threshold)
      refs.dot.title = 'At or above auto-purge threshold';
    } else if (ratio >= 0.8) {
      refs.dot.style.background = '#f9e2af'; // Amber (approaching threshold)
      refs.dot.title = 'Approaching auto-purge threshold';
    } else {
      refs.dot.style.background = '#a6e3a1'; // Green (healthy)
      refs.dot.title = 'Auto-purge active';
    }
  };

  // 3. Core purge routine (reason: 'manual' | 'auto')
  const runPurge = (reason = 'manual') => {
    ensureStyles();

    const nodesBefore = document.getElementsByTagName('*').length;
    if (reason === 'auto' && nodesBefore < CONFIG.maxDomNodes) {
      updateHud();
      return;
    }

    const replies = Array.from(document.querySelectorAll('model-response'));
    if (replies.length <= CONFIG.keepReplies) {
      if (reason === 'manual') {
        console.log(
          `[PURGE-DOM] Only ${replies.length} replies found ` +
          `(keepReplies=${CONFIG.keepReplies}, nodes=${nodesBefore}). Nothing removed.`
        );
      }
      updateHud();
      return;
    }

    const keptReplies = replies.slice(-CONFIG.keepReplies);
    const protectedNodes = new Set(keptReplies);

    // Protect each kept reply's single-turn wrapper and paired user-query
    for (const reply of keptReplies) {
      const container = reply.closest('.conversation-container');
      if (container && container.querySelectorAll('model-response').length === 1) {
        protectedNodes.add(container);
        if (CONFIG.keepUserPrompts) {
          const prompt = container.querySelector('user-query');
          if (prompt) protectedNodes.add(prompt);
        }
      } else if (CONFIG.keepUserPrompts) {
        const prev = reply.previousElementSibling;
        if (prev && prev.tagName.toLowerCase() === 'user-query') {
          protectedNodes.add(prev);
        }
      }
    }

    // Never delete a protected node, its ancestors, or its descendants
    const isProtected = (node) => {
      for (const kept of protectedNodes) {
        if (node === kept || node.contains(kept) || kept.contains(node)) {
          return true;
        }
      }
      return false;
    };

    // Remove only older turns guaranteed not to touch any kept reply
    const oldReplies = replies.slice(0, replies.length - CONFIG.keepReplies);
    let removedTurns = 0;

    for (const oldReply of oldReplies) {
      const container = oldReply.closest('.conversation-container');
      const target = (container && container.querySelectorAll('model-response').length === 1)
        ? container
        : oldReply;

      if (isProtected(target)) continue;

      if (target === oldReply) {
        const prev = oldReply.previousElementSibling;
        if (prev && prev.tagName.toLowerCase() === 'user-query' && !isProtected(prev)) {
          prev.replaceChildren();
          prev.remove();
        }
      }

      target.replaceChildren();
      target.remove();
      removedTurns++;
    }

    // Sweep any stray older user-query elements outside protected nodes
    const allPrompts = document.querySelectorAll('user-query');
    let strayPrompts = 0;
    for (const prompt of allPrompts) {
      if (!isProtected(prompt)) {
        prompt.replaceChildren();
        prompt.remove();
        strayPrompts++;
      }
    }

    // Trigger V8 garbage collection when launched with --expose-gc
    const gcRan = isGcAvailable();
    if (gcRan) window.gc();

    const nodesAfter = document.getElementsByTagName('*').length;
    console.log(
      `[PURGE-DOM:${reason}] Kept last ${keptReplies.length} replies | Removed ${removedTurns} old turns` +
      `${strayPrompts ? ` (+${strayPrompts} prompts)` : ''} | ` +
      `DOM nodes: ${nodesBefore} ⟶ ${nodesAfter} | GC: ${gcRan ? 'triggered' : 'INACTIVE (launch via Launch-GeminiEdge.ps1)'}`
    );

    updateHud();
  };

  // 3a. Remove the newest N turns from the local DOM (e.g., before exporting after compaction)
  const purgeLastTurn = (count = 1) => {
    const n = Math.max(1, Number.parseInt(count, 10) || 1);
    const nodesBefore = document.getElementsByTagName('*').length;
    const replies = Array.from(document.querySelectorAll('model-response'));

    if (replies.length === 0) {
      console.log('[PURGE-DOM:last] No model-response turns found in DOM.');
      updateHud();
      return 0;
    }

    const targets = replies.slice(-n);
    let removed = 0;

    for (const reply of targets) {
      const container = reply.closest('.conversation-container');
      if (container && container.querySelectorAll('model-response').length === 1) {
        container.replaceChildren();
        container.remove();
      } else {
        const prev = reply.previousElementSibling;
        if (prev && prev.tagName.toLowerCase() === 'user-query') {
          prev.replaceChildren();
          prev.remove();
        }
        reply.replaceChildren();
        reply.remove();
      }
      removed++;
    }

    const gcRan = isGcAvailable();
    if (gcRan) window.gc();

    const nodesAfter = document.getElementsByTagName('*').length;
    console.log(
      `[PURGE-DOM:last] Removed last ${removed} turn(s) | ` +
      `DOM nodes: ${nodesBefore} ⟶ ${nodesAfter} | GC: ${gcRan ? 'triggered' : 'INACTIVE'}`
    );
    updateHud();
    return removed;
  };

  // 3b. One-click chat recovery & local .txt export (pauses auto-purge while scrolling)
  const runExport = async (explicitCutoff, options = {}) => {
    if (isExporting) return;

    // Prompt for optional Overview cutoff phrase (Cancel aborts; blank exports all loaded turns)
    let target = '';
    if (typeof explicitCutoff === 'string') {
      target = explicitCutoff.trim();
    } else {
      const raw = window.prompt(
        'Enter cutoff phrase from your Overview file (leave blank to export all loaded turns, or Cancel to abort):'
      );
      if (raw === null) return;
      target = raw.trim();
    }

    const wasActive = timerId !== null;
    isExporting = true;
    if (wasActive) stopWatcher(true);
    if (hudRefs && hudRefs.exportBtn) {
      hudRefs.exportBtn.disabled = true;
      hudRefs.exportBtn.textContent = 'Exporting...';
    }

    const getTurns = () => Array.from(document.querySelectorAll('user-query, model-response'));
    const getText = (el) => (el.innerText || el.textContent || '').trim();
    const findChatScroller = () => {
      let el = getTurns()[0] ? getTurns()[0].parentElement : null;
      while (el && el !== document.body) {
        const oy = window.getComputedStyle(el).overflowY;
        if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 50) {
          return el;
        }
        el = el.parentElement;
      }
      return document.scrollingElement;
    };

    // Collect DOM nodes belonging to the newest N turns (reply + paired prompt):
    const collectNewestTurnNodes = (turns, turnCount) => {
      const ignored = new Set();
      if (turnCount <= 0 || turns.length === 0) return ignored;
      let remaining = turnCount;
      for (let idx = turns.length - 1; idx >= 0 && remaining > 0; idx--) {
        const node = turns[idx];
        ignored.add(node);
        if (node.tagName.toLowerCase() === 'model-response') {
          const prev = turns[idx - 1];
          if (prev && prev.tagName.toLowerCase() === 'user-query') {
            ignored.add(prev);
            idx--;
          }
          remaining--;
        } else if (idx === turns.length - 1) {
          remaining--;
        }
      }
      return ignored;
    };

    try {
      const scroller = findChatScroller();
      const initialTurns = getTurns();
      const requestedSkip = Number.isInteger(options?.skipLastTurns) && options.skipLastTurns > 0
        ? options.skipLastTurns
        : 0;
      let ignoredTurns = collectNewestTurnNodes(initialTurns, requestedSkip);

      // If the cutoff only matches the newest turn at the bottom, offer to skip it and keep scrolling:
      if (target && requestedSkip === 0 && initialTurns.length > 0) {
        const newestNodes = collectNewestTurnNodes(initialTurns, 1);
        const matchesEarlier = initialTurns.some((t) => !newestNodes.has(t) && getText(t).includes(target));
        const matchesNewest = initialTurns.some((t) => newestNodes.has(t) && getText(t).includes(target));
        if (!matchesEarlier && matchesNewest) {
          const shouldSkip = window.confirm(
            'Cutoff phrase matched the newest turn at the bottom of the chat.\n\n' +
            'Click OK to ignore the newest turn and keep scrolling up for an earlier match.\n' +
            'Click Cancel to stop here and export from the newest turn.'
          );
          if (shouldSkip) {
            ignoredTurns = newestNodes;
            console.log('[PURGE-DOM:export] Ignoring newest turn while searching for an earlier cutoff match.');
          }
        }
      }

      let lastCount = -1;
      let stale = 0;

      for (let i = 0; i < CONFIG.exportMaxScrolls; i++) {
        const turns = getTurns();
        if (target && turns.some((t) => !ignoredTurns.has(t) && getText(t).includes(target))) {
          console.log(`[PURGE-DOM:export] Found "${target}" after ${i} scroll(s) (${turns.length} turns loaded).`);
          break;
        }

        if (turns.length === lastCount) {
          stale++;
          if (stale >= CONFIG.exportMaxStale) {
            console.log(`[PURGE-DOM:export] Stopped loading at ${turns.length} turns.`);
            break;
          }
          scroller.scrollTop = 120;
          await new Promise((r) => window.setTimeout(r, 150));
        } else {
          stale = 0;
          lastCount = turns.length;
        }

        if (turns[0]) turns[0].scrollIntoView({ block: 'start' });
        scroller.scrollTop = 0;
        scroller.dispatchEvent(new Event('scroll'));
        await new Promise((r) => window.setTimeout(r, CONFIG.exportDelayMs));
      }

      const allTurns = getTurns();
      const startIdx = target
        ? allTurns.findIndex((t) => !ignoredTurns.has(t) && getText(t).includes(target))
        : 0;
      const slice = startIdx >= 0 ? allTurns.slice(startIdx) : allTurns;

      const output = slice
        .map((el, idx) => {
          const role = el.tagName.toLowerCase() === 'user-query' ? 'USER' : 'MODEL';
          return `=== [${idx + 1}] ${role} ===\n${getText(el)}`;
        })
        .join('\n\n');

      const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
      a.download = `Gemini_Chat_Export_${stamp}.txt`;
      a.click();
      console.log(
        target && startIdx >= 0
          ? `[PURGE-DOM:export] Exported ${slice.length} turns starting at match #${startIdx + 1}.`
          : `[PURGE-DOM:export] Exported ${slice.length} loaded turns.`
      );

      // Wait briefly for Edge to hand the Blob off to Downloads, then purge bloated DOM + run GC:
      await new Promise((r) => window.setTimeout(r, 1000));
      URL.revokeObjectURL(url);
      runPurge('manual');
    } finally {
      isExporting = false;
      if (wasActive) startWatcher(true);
      if (hudRefs && hudRefs.exportBtn) {
        hudRefs.exportBtn.disabled = false;
        hudRefs.exportBtn.textContent = 'Done';
        window.setTimeout(() => {
          if (hudRefs && hudRefs.exportBtn && !isExporting) {
            hudRefs.exportBtn.textContent = 'Export';
          }
        }, 1200);
      }
      updateHud();
    }
  };

  // 4. Watcher lifecycle controls
  const startWatcher = (silent = false) => {
    if (timerId !== null) window.clearInterval(timerId);
    timerId = window.setInterval(() => runPurge('auto'), CONFIG.checkIntervalMs);
    updateHud();
    if (!silent) {
      console.log(
        `[PURGE-DOM] Auto-purge armed: triggers at >= ${CONFIG.maxDomNodes} DOM nodes ` +
        `(checking every ${CONFIG.checkIntervalMs} ms).`
      );
    }
  };

  const stopWatcher = (silent = false) => {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
      if (!silent) console.log('[PURGE-DOM] Auto-purge watcher paused.');
    }
    updateHud();
  };

  // 4b. Keyboard shortcuts (Alt+Shift+E = Export, Alt+Shift+P = Purge)
  const onKeyDown = (e) => {
    if (!CONFIG.enableHotkeys || e.repeat || !e.altKey || !e.shiftKey || e.ctrlKey || e.metaKey) {
      return;
    }

    if (e.code === 'KeyE') {
      e.preventDefault();
      runExport();
    } else if (e.code === 'KeyP') {
      e.preventDefault();
      runPurge('manual');
    }
  };

  // 5. Initialize on page load and warn clearly if --expose-gc is missing
  if (!isGcAvailable()) {
    console.warn(
      '[PURGE-DOM] window.gc() is NOT available in this Edge window. ' +
      'DOM pruning and CSS containment are active, but V8 garbage collection is inactive. ' +
      'Launch Microsoft Edge via Launch-GeminiEdge.ps1 (GeminiEdge / GE) so --expose-gc takes effect.'
    );
  }

  if (CONFIG.runImmediately) {
    runPurge('manual');
  } else {
    ensureStyles();
  }

  if (CONFIG.autoPurge) {
    startWatcher();
  } else {
    updateHud();
  }

  if (CONFIG.enableHotkeys) {
    window.addEventListener('keydown', onKeyDown);
  }

  window.__geminiDomPurge = {
    runNow: () => runPurge('manual'),
    purgeLastTurn: (count = 1) => purgeLastTurn(count),
    exportChat: (cutoff, options) => runExport(cutoff, options),
    start: () => startWatcher(false),
    stop: (silent = false) => stopWatcher(silent),
    toggleHud: () => {
      const el = document.getElementById(CONFIG.hudId);
      if (el) {
        el.style.display = el.style.display === 'none' ? 'flex' : 'none';
      }
    },
    destroy: () => {
      stopWatcher(true);
      window.removeEventListener('keydown', onKeyDown);
      const el = document.getElementById(CONFIG.hudId);
      if (el) el.remove();
    },
    status: () => ({
      active: timerId !== null,
      gcAvailable: isGcAvailable(),
      domNodes: document.getElementsByTagName('*').length,
      maxDomNodes: CONFIG.maxDomNodes,
      repliesInDom: document.querySelectorAll('model-response').length
    })
  };
})();
