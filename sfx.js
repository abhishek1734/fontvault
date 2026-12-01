// sfx.js — Always-on UI SFX controller for FontVault (powered by romainsimon/uisfx)
(function () {
  if (window.FontVaultSFX) return;

  const PREF_KEY = "fontvault:sound";
  const DEFAULT_PACK = "minimal";
  const DEFAULT_VOLUME = 0.65;

  const currentScript = document.currentScript;
  const scriptBase = currentScript && currentScript.src
    ? currentScript.src
    : `${window.location.origin}/sfx.js`;
  const moduleUrl = new URL("./vendor/uisfx.mjs", scriptBase).href;

  function readSavedPrefs() {
    try {
      const raw = localStorage.getItem(PREF_KEY);
      if (!raw) return { pack: DEFAULT_PACK, volume: DEFAULT_VOLUME, enabled: true };
      const parsed = JSON.parse(raw);
      return {
        pack: typeof parsed.pack === "string" ? parsed.pack : DEFAULT_PACK,
        volume: typeof parsed.volume === "number" ? parsed.volume : DEFAULT_VOLUME,
        enabled: true
      };
    } catch {
      return { pack: DEFAULT_PACK, volume: DEFAULT_VOLUME, enabled: true };
    }
  }

  function writeSavedPrefs(prefs) {
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify(Object.assign({}, prefs, { enabled: true })));
    } catch {}
  }

  const saved = readSavedPrefs();
  writeSavedPrefs(saved);

  let audioCtx = null;
  let player = null;
  let loadPromise = null;
  let lastExplicitCueAt = 0;
  let preloaded = false;

  function warmCoreCues() {
    if (preloaded || !player || !audioCtx || audioCtx.state !== "running") return;
    preloaded = true;
    try {
      player.preload(["hover", "press", "select", "forward", "open", "close"]);
    } catch {}
  }

  function ensureAudioContext() {
    if (!audioCtx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (Ctor) {
        try {
          audioCtx = new Ctor({ latencyHint: "interactive" });
          audioCtx.addEventListener("statechange", () => {
            if (audioCtx && audioCtx.state === "running") {
              warmCoreCues();
            }
          });
        } catch {
          audioCtx = null;
        }
      }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().then(() => {
        warmCoreCues();
      }).catch(() => {});
    } else if (audioCtx && audioCtx.state === "running") {
      warmCoreCues();
    }
    return audioCtx;
  }

  // Eagerly initialize & attempt resume immediately on page load (works immediately when browser allows Sound autoplay)
  ensureAudioContext();

  function initPlayer() {
    if (loadPromise) return loadPromise;
    const ctx = ensureAudioContext();
    loadPromise = import(moduleUrl)
      .then((mod) => {
        player = mod.createUISFX({
          pack: saved.pack || DEFAULT_PACK,
          volume: typeof saved.volume === "number" ? saved.volume : DEFAULT_VOLUME,
          enabled: true,
          preferences: { key: PREF_KEY },
          context: ctx || undefined
        });
        player.setEnabled(true);
        warmCoreCues();
        return player;
      })
      .catch((err) => {
        console.warn("[FontVaultSFX] Failed to load uisfx module:", err);
        return null;
      });
    return loadPromise;
  }

  function unlockFromGesture() {
    ensureAudioContext();
    if (player) {
      player.setEnabled(true);
      player.unlock().then((ok) => {
        if (ok) warmCoreCues();
      }).catch(() => {});
    } else {
      initPlayer().then((p) => {
        if (p) {
          p.setEnabled(true);
          p.unlock().then((ok) => {
            if (ok) warmCoreCues();
          }).catch(() => {});
        }
      });
    }
  }

  ["pointerdown", "pointerup", "mousedown", "click", "keydown", "touchstart"].forEach((evt) => {
    window.addEventListener(evt, unlockFromGesture, { capture: true, passive: true });
  });

  // Preload local Web Audio synthesis module immediately
  initPlayer();

  function canPlayNow(allowGestureUnlock) {
    if (!player) return false;
    if (!audioCtx) return false;
    if (audioCtx.state === "running") return true;
    if (allowGestureUnlock) {
      ensureAudioContext();
      return true;
    }
    return false;
  }

  function playInternal(cue, options, isAmbient, allowGestureUnlock) {
    if (!cue || !canPlayNow(allowGestureUnlock)) return null;
    if (!isAmbient) {
      lastExplicitCueAt = performance.now();
    }
    try {
      return player.play(cue, options);
    } catch {
      return null;
    }
  }

  function play(cue, options) {
    return playInternal(cue, options, false, true);
  }

  function startLoop(cue, options) {
    if (!cue || !canPlayNow(true)) {
      return { stop() {} };
    }
    lastExplicitCueAt = performance.now();
    let handle = null;
    try {
      handle = player.play(cue, Object.assign({ loop: true }, options || {}));
    } catch {
      handle = null;
    }
    return {
      stop() {
        if (handle && typeof handle.stop === "function") {
          try {
            handle.stop();
          } catch {}
          handle = null;
        }
      }
    };
  }

  // ── Global Interaction Sound Wiring (Hover, Press, Focus, Typing, Sliders, Menus, Clicks) ──
  const HOVER_SELECTOR = [
    "a",
    "button",
    "[role='button']",
    "summary",
    "select",
    "label.dropdown-checkbox-item",
    ".cat-pill",
    ".trending-new-card",
    ".trending-mood-chip",
    ".mega-category-card",
    ".mega-mood-tag",
    ".mega-featured-link",
    ".nav-center-link",
    ".nav-pill-btn",
    ".filter-dropdown-btn",
    ".search-dropdown-item",
    ".search-dropdown-recent-item",
    ".collection-card",
    ".blog-card",
    ".style-card",
    ".glyph-grid-cell",
    ".specimen-nav-tab",
    ".glyph-tab",
    ".color-circle",
    ".segment-btn",
    ".fp-mode-btn",
    ".fp-tone-tag",
    ".fp-suggestion-link",
    ".fp-hero-chip",
    ".fp-pair-card",
    ".fp-saved-card",
    ".fp-tb-btn",
    ".carousel-card",
    ".faq-trigger",
    ".specs-accordion-header",
    ".uploader-dropzone",
    ".font-card",
    ".compare-chip",
    ".showcase-card"
  ].join(",");

  const PRESS_SELECTOR = [
    "a",
    "button",
    "[role='button']",
    "summary",
    "select",
    "label.dropdown-checkbox-item",
    "input[type='range']",
    "input[type='checkbox']",
    "input[type='radio']",
    ".cat-pill",
    ".trending-new-card",
    ".trending-mood-chip",
    ".mega-category-card",
    ".mega-mood-tag",
    ".filter-dropdown-btn",
    ".search-dropdown-item",
    ".search-dropdown-recent-item",
    ".collection-card",
    ".blog-card",
    ".style-card",
    ".glyph-grid-cell",
    ".specimen-nav-tab",
    ".glyph-tab",
    ".color-circle",
    ".segment-btn",
    ".fp-mode-btn",
    ".fp-tone-tag",
    ".fp-suggestion-link",
    ".fp-hero-chip",
    ".fp-pair-card",
    ".fp-saved-card",
    ".fp-tb-btn",
    ".carousel-card",
    ".faq-trigger",
    ".specs-accordion-header",
    ".uploader-dropzone"
  ].join(",");

  let globalHooksInstalled = false;
  function installGlobalInteractionHooks() {
    if (globalHooksInstalled) return;
    globalHooksInstalled = true;

    let lastHoveredEl = null;

    // 1. Hover feedback on all interactive targets (fine pointers)
    document.addEventListener("pointerover", (e) => {
      if (e.pointerType === "touch") return;
      if (!(e.target instanceof Element)) return;
      const target = e.target.closest(HOVER_SELECTOR);
      if (!target || target === lastHoveredEl) return;
      if (e.relatedTarget instanceof Element && target.contains(e.relatedTarget)) return;
      lastHoveredEl = target;
      playInternal("hover", { volume: 0.14, cooldownMs: 45 }, true, false);
    }, { passive: true });

    document.addEventListener("pointerout", (e) => {
      if (!lastHoveredEl) return;
      if (!(e.relatedTarget instanceof Element) || !lastHoveredEl.contains(e.relatedTarget)) {
        lastHoveredEl = null;
      }
    }, { passive: true });

    // 2. Tactile press on interactive controls
    document.addEventListener("pointerdown", (e) => {
      if (!(e.target instanceof Element)) return;
      const target = e.target.closest(PRESS_SELECTOR);
      if (!target) return;
      if (target instanceof HTMLButtonElement && target.disabled) return;
      playInternal("press", { volume: 0.15, cooldownMs: 40 }, true, true);
    }, { capture: true, passive: true });

    // 3. Fallback click sound for any control/link that didn't trigger an explicit semantic cue
    document.addEventListener("click", (e) => {
      if (!(e.target instanceof Element)) return;
      const target = e.target.closest(PRESS_SELECTOR);
      if (!target) return;
      if (target instanceof HTMLButtonElement && target.disabled) return;

      const now = performance.now();
      if (now - lastExplicitCueAt < 65) return;

      // Filter dropdown toggle buttons
      if (target.closest(".filter-dropdown-btn")) {
        const wrapper = target.closest(".filter-dropdown-wrapper");
        const isOpen = wrapper ? wrapper.classList.contains("open") : false;
        playInternal(isOpen ? "open" : "close", { volume: 0.24 }, true, true);
        return;
      }

      const link = target.closest("a[href], .carousel-card, .trending-new-card, .search-dropdown-item");
      playInternal(link ? "forward" : "select", { volume: 0.18, cooldownMs: 40 }, true, true);
    });

    // 4. Focus cue on inputs, textareas, selects, and editable specimens
    document.addEventListener("focusin", (e) => {
      if (!(e.target instanceof Element)) return;
      if (e.target.matches("input, textarea, select, [contenteditable='true']")) {
        playInternal("focus", { volume: 0.11, cooldownMs: 180 }, true, false);
      }
    }, { passive: true });

    // 5. Typing & range slider scrubbing cues
    document.addEventListener("input", (e) => {
      if (!(e.target instanceof Element)) return;
      if (e.target.matches("input[type='range']")) {
        playInternal("seek", { volume: 0.12, cooldownMs: 65 }, true, true);
      } else if (e.target.matches("input, textarea, [contenteditable='true']")) {
        playInternal("typing", { volume: 0.08, cooldownMs: 45 }, true, true);
      }
    }, { passive: true });

    // 6. Select dropdown changes
    document.addEventListener("change", (e) => {
      if (!(e.target instanceof Element)) return;
      if (e.target.matches("select")) {
        if (performance.now() - lastExplicitCueAt >= 65) {
          playInternal("select", { volume: 0.2 }, true, true);
        }
      }
    }, { passive: true });

    // 7. Drag-over feedback on font upload dropzones
    document.addEventListener("dragenter", (e) => {
      if (!(e.target instanceof Element)) return;
      if (e.target.closest(".uploader-dropzone, #dropzone")) {
        playInternal("drag-start", { volume: 0.2, cooldownMs: 300 }, true, false);
      }
    }, { passive: true });

    // 8. Mega menu & search dropdown open/close state transitions
    const bindMenuHooks = () => {
      const megaDropdown = document.getElementById("categories-dropdown") || document.querySelector(".nav-mega-dropdown");
      if (megaDropdown && !megaDropdown.dataset.sfxBound) {
        megaDropdown.dataset.sfxBound = "true";
        let megaOpen = false;
        megaDropdown.addEventListener("mouseenter", () => {
          if (!megaOpen) {
            megaOpen = true;
            playInternal("open", { volume: 0.2 }, true, false);
          }
        }, { passive: true });
        megaDropdown.addEventListener("mouseleave", () => {
          if (megaOpen) {
            megaOpen = false;
            playInternal("close", { volume: 0.16 }, true, false);
          }
        }, { passive: true });
      }

      const searchDropdown = document.getElementById("search-dropdown");
      if (searchDropdown && !searchDropdown.dataset.sfxObserved && typeof MutationObserver !== "undefined") {
        searchDropdown.dataset.sfxObserved = "true";
        let wasVisible = searchDropdown.classList.contains("visible");
        const observer = new MutationObserver(() => {
          const isVisible = searchDropdown.classList.contains("visible");
          if (isVisible !== wasVisible) {
            wasVisible = isVisible;
            playInternal(isVisible ? "open" : "close", { volume: 0.16, cooldownMs: 120 }, true, false);
          }
        });
        observer.observe(searchDropdown, { attributes: true, attributeFilter: ["class"] });
      }
    };

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bindMenuHooks);
    } else {
      bindMenuHooks();
    }
    setTimeout(bindMenuHooks, 150);
  }

  installGlobalInteractionHooks();

  window.FontVaultSFX = {
    play,
    startLoop,
    isEnabled: () => true,
    setEnabled: () => {
      writeSavedPrefs(saved);
      if (player) player.setEnabled(true);
      return true;
    },
    toggle: () => true,
    mountSoundToggle: () => {},
    getPack: () => (player ? player.getPack() : saved.pack),
    setPack: (pack) => {
      saved.pack = pack;
      writeSavedPrefs(saved);
      if (player) player.setPack(pack);
    },
    getVolume: () => (player ? player.getVolume() : saved.volume),
    setVolume: (vol) => {
      saved.volume = vol;
      writeSavedPrefs(saved);
      if (player) player.setVolume(vol);
    },
    stopAll: () => {
      if (player) player.stopAll();
    },
    ready: () => initPlayer()
  };
})();
