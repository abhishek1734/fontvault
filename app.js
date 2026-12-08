// =============================================================
//  FONTVAULT — app.js  (Free fonts, dark mode, compare, pairings)
// =============================================================

// --- CURATED MULTI-PROVIDER DATABASE ---

// ─────────────────────────────────────────────────
//  TRENDING font IDs (shown in the top strip)
// ─────────────────────────────────────────────────
const trendingFontIds = [
  "instrument-serif", "satoshi", "clash-display", "switzer", "boska", 
  "bebas-neue", "tanker", "zodiak", "roboto", "open-sans", "lato", 
  "montserrat", "oswald", "source-sans-pro", "raleway", "ubuntu", 
  "playfair-display", "merriweather", "nunito", "rubik", "work-sans"
];

// Fonts load on demand via IntersectionObserver as cards approach the viewport

// ─────────────────────────────────────────────────
//  FILTER CONFIG & STATE
// ─────────────────────────────────────────────────
const filterGroups = {
  "Provider":     ["All Sources", ...(window.FONTVAULT_LIBRARIES || []).map(l => l.id)],
  "License":      ["All Licenses", ...(window.FONTVAULT_LICENSE_FILTERS || []).map(l => l.id)],
  "Availability": ["All","Free","Free for Personal","Subscription","Unverified","Custom"],
  "Style":        ["Serif","Sans-Serif","Display","Monospace","Script"],
  "Mood":         ["Elegant","Minimal","Vintage","Bold","Playful","Formal","Modern"],
  "Use Case":     ["Editorial","UI","Poster","Web","Packaging","Branding"]
};

let activeFilters = {
  "Provider":     new Set(),
  "License":      new Set(),
  "Commercial":   false,
  "Variable":     false,
  "Availability": "All",
  "Style":        null,
  "Mood":         new Set(),
  "Use Case":     null,
  "Favorites":    false
};

window.fontLookupMap = new Map();
function registerLoadedFonts(list) {
  (list || []).forEach(f => {
    if (f && (f.id || f.canonicalId)) {
      window.fontLookupMap.set(f.id || f.canonicalId, f);
    }
  });
}
if (typeof fontsData !== "undefined") registerLoadedFonts(fontsData);
function findFontById(id) {
  return window.fontLookupMap.get(id) || (typeof fontsData !== "undefined" ? fontsData.find(f => f.id === id || f.canonicalId === id) : null);
}

const apiCatalogState = {
  available: true,
  page: 1,
  limit: 24,
  total: typeof fontsData !== "undefined" ? fontsData.length : 0,
  catalogTotal: window.FONTVAULT_STATS?.canonicalCount || (typeof fontsData !== "undefined" ? fontsData.length : 0),
  items: [],
  stats: window.FONTVAULT_STATS || null,
  requestToken: 0,
  loading: false,
  abortController: null
};

window.searchQuery = "";
let globalPreviewText = "";
let selectedFont = null;

// ─────────────────────────────────────────────────
//  COMPARE STATE (max 3 fonts)
// ─────────────────────────────────────────────────
let compareSet = new Set();


// ─────────────────────────────────────────────────
//  DARK MODE
// ─────────────────────────────────────────────────
function applyTheme(dark) {
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
  const icon = document.getElementById("dark-icon");
  if (!icon) return;
  icon.innerHTML = dark
    ? `<circle cx="12" cy="12" r="5" stroke="currentColor" stroke-width="2"/><line x1="12" y1="1" x2="12" y2="3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="12" y1="21" x2="12" y2="23" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="1" y1="12" x2="3" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="21" y1="12" x2="23" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`
    : `<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function toggleDarkMode() {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const next = !isDark;
  localStorage.setItem("fontvault-dark", next ? "1" : "0");
  applyTheme(next);
  window.FontVaultSFX?.play(next ? "toggle-on" : "toggle-off");
}

// ─────────────────────────────────────────────────
//  SCROLL PROGRESS BAR
// ─────────────────────────────────────────────────
function updateScrollProgress() {
  const bar = document.getElementById("progress-bar");
  if (!bar) return;
  const doc = document.documentElement;
  const scrolled = doc.scrollTop || document.body.scrollTop;
  const total = doc.scrollHeight - doc.clientHeight;
  bar.style.width = total > 0 ? (scrolled / total * 100) + "%" : "0%";
}

// ─────────────────────────────────────────────────
//  DOM ELEMENTS
// ─────────────────────────────────────────────────
const el = {
  fontGrid:        document.getElementById("font-grid"),
  filterContainer: document.getElementById("filter-groups-container"),
  clearFiltersBtn: document.getElementById("clear-filters-btn"),
  searchInput:     document.getElementById("search-input"),
  browseBtn:       document.getElementById("btn-browse-fonts"),
  freeDownloadsBtn:document.getElementById("btn-free-downloads"),
  scrollArrow:     document.getElementById("scroll-arrow"),
  trendingStrip:   document.getElementById("trending-strip"),
  darkToggle:      document.getElementById("dark-toggle"),
  progressBar:     document.getElementById("progress-bar"),
  // Compare
  compareTray:     document.getElementById("compare-tray"),
  compareTrayFonts:document.getElementById("compare-tray-fonts"),
  compareNowBtn:   document.getElementById("compare-now-btn"),
  compareClearBtn: document.getElementById("compare-tray-clear"),
  compareOverlay:  document.getElementById("compare-overlay"),
  compareOverlayBody:document.getElementById("compare-overlay-body"),
  compareCloseBtn: document.getElementById("compare-close-btn"),
  compareSharedInput:document.getElementById("compare-shared-input")
};

// ─────────────────────────────────────────────────
//  FILTERS & DESCRIPTIONS (TOOLTIPS)
// ─────────────────────────────────────────────────
const filterDescriptions = {
  // Styles
  "Serif": "Classic letterforms with decorative strokes/serifs, ideal for editorial & books",
  "Sans-Serif": "Clean, modern, geometric or humanist letterforms without serifs",
  "Display": "Expressive, high-character typefaces made for large headlines & logos",
  "Monospace": "Fixed-width fonts ideal for coding, data tables, and technical aesthetics",
  "Script": "Fluid, handwritten, or calligraphic letterforms with artistic flair",
  
  // Moods
  "Elegant": "Refined, high-contrast, luxurious aesthetics",
  "Minimal": "Understated, simple, distraction-free geometry",
  "Vintage": "Heritage, retro, and nostalgic typography",
  "Bold": "Heavy, commanding, and impactful weight",
  "Playful": "Fun, dynamic, quirky, and approachable feel",
  "Formal": "Authoritative, traditional, and serious corporate tones",
  "Modern": "Contemporary, futuristic, and forward-looking",

  // Use Cases
  "Editorial": "Magazines, book layouts, journalism, and long-form articles",
  "UI": "Optimized for interfaces, buttons, menus, and dashboards",
  "Poster": "Large-scale printing, banners, and advertising displays",
  "Web": "Fast rendering, versatile typography for websites and landing pages",
  "Packaging": "Labels, boxes, merchandise, and luxury physical goods",
  "Branding": "Logos, brand identities, and design system guidelines",

  // Providers & Availability
  "Google Fonts": "Open-source, free fonts hosted on Google Fonts CDN",
  "Adobe Fonts": "Free typefaces from the Adobe Fonts library",
  "Fontshare": "Quality free typefaces from the Indian Type Foundry",
  "Dafont": "Independent & creative typefaces",
  "Free": "100% free for personal and commercial use",
  "Free for Personal": "Free for non-commercial personal projects",
  "Custom": "Locally hosted or uploaded custom fonts"
};

// ─────────────────────────────────────────────────
//  MULTI-SELECT PROVIDER & MOOD FILTER ENGINE
// ─────────────────────────────────────────────────
function getSelectedProviders() {
  if (activeFilters["Provider"] instanceof Set) return activeFilters["Provider"];
  if (Array.isArray(activeFilters["Provider"])) return new Set(activeFilters["Provider"]);
  if (typeof activeFilters["Provider"] === "string" && activeFilters["Provider"] !== "All Providers" && activeFilters["Provider"] !== "All Sources") {
    const provMap = { "Google Fonts": "google-fonts", "Fontshare": "fontshare", "Adobe Fonts": "adobe-fonts", "google": "google-fonts", "adobe": "adobe-fonts" };
    return new Set([provMap[activeFilters["Provider"]] || activeFilters["Provider"].toLowerCase()]);
  }
  return new Set();
}

function getSelectedLicenses() {
  if (activeFilters["License"] instanceof Set) return activeFilters["License"];
  if (Array.isArray(activeFilters["License"])) return new Set(activeFilters["License"]);
  return new Set();
}

function getSelectedMoods() {
  if (activeFilters["Mood"] instanceof Set) return activeFilters["Mood"];
  if (Array.isArray(activeFilters["Mood"])) return new Set(activeFilters["Mood"]);
  if (typeof activeFilters["Mood"] === "string" && activeFilters["Mood"] !== "All Moods") {
    return new Set([activeFilters["Mood"]]);
  }
  return new Set();
}

function closeAllFilterDropdowns() {
  document.querySelectorAll(".filter-dropdown-menu").forEach(m => m.classList.remove("open"));
  document.querySelectorAll(".filter-dropdown-btn").forEach(b => b.setAttribute("aria-expanded", "false"));
}

document.addEventListener("click", e => {
  if (!e.target.closest(".filter-dropdown-wrapper")) {
    closeAllFilterDropdowns();
  }
});

let filterDropdownTogglesInitialized = false;
function setupFilterDropdownToggles() {
  if (filterDropdownTogglesInitialized) return;
  filterDropdownTogglesInitialized = true;

  ["provider", "license", "mood"].forEach(type => {
    const btn = document.getElementById(`${type}-filter-btn`);
    const menu = document.getElementById(`${type}-dropdown-menu`);
    if (btn && menu) {
      btn.addEventListener("click", e => {
        e.stopPropagation();
        const isOpen = menu.classList.contains("open");
        closeAllFilterDropdowns();
        if (!isOpen) {
          menu.classList.add("open");
          btn.setAttribute("aria-expanded", "true");
        }
      });
    }
  });
}

function updateResultsCounter() {
  const countEl = document.getElementById("font-results-count");
  if (!countEl) return;
  if (apiCatalogState.available && !activeFilters["Favorites"] && apiCatalogState.stats) {
    if (apiCatalogState.loading) {
      countEl.textContent = "Updating typefaces...";
      return;
    }
    const totalShown = apiCatalogState.total ?? apiCatalogState.stats.canonicalCount;
    const catTotal = apiCatalogState.catalogTotal || apiCatalogState.stats.canonicalCount;
    const libCount = (apiCatalogState.stats.libraries || []).filter(l => l.count > 0).length || 18;
    countEl.textContent = totalShown === catTotal
      ? `Showing ${catTotal.toLocaleString()} verified typefaces across ${libCount} libraries`
      : `Showing ${totalShown.toLocaleString()} of ${catTotal.toLocaleString()} typefaces`;
    return;
  }
  const filtered = getFilteredFonts();
  const total = fontsData.length;
  if (filtered.length === total) {
    countEl.textContent = `Showing all ${total} typefaces`;
  } else {
    countEl.textContent = `Showing ${filtered.length} of ${total} typefaces`;
  }
}

function renderActiveTags() {
  const tagsContainer = document.getElementById("active-filter-tags");
  if (!tagsContainer) return;
  tagsContainer.innerHTML = "";

  const activeItems = [];
  if (activeFilters["Style"]) {
    activeItems.push({
      label: activeFilters["Style"],
      clear: () => { activeFilters["Style"] = null; }
    });
  }
  if (activeFilters["Favorites"]) {
    activeItems.push({
      label: "♥ Saved",
      clear: () => {
        activeFilters["Favorites"] = false;
        const vb = document.getElementById("vault-btn");
        if (vb) vb.classList.remove("active");
      }
    });
  }

  // Multi-select providers (18 libraries)
  const selProviders = getSelectedProviders();
  selProviders.forEach(pKey => {
    const lib = (window.FONTVAULT_LIBRARIES || []).find(l => l.id === pKey);
    activeItems.push({
      label: lib ? lib.name : pKey,
      clear: () => {
        selProviders.delete(pKey);
        activeFilters["Provider"] = selProviders;
      }
    });
  });

  // Multi-select licenses
  const selLicenses = getSelectedLicenses();
  selLicenses.forEach(lKey => {
    const lic = (window.FONTVAULT_LICENSE_FILTERS || []).find(l => l.id === lKey);
    activeItems.push({
      label: lic ? lic.name : lKey,
      clear: () => {
        selLicenses.delete(lKey);
        activeFilters["License"] = selLicenses;
      }
    });
  });

  if (activeFilters["Commercial"]) {
    activeItems.push({
      label: "Commercial Use",
      clear: () => { activeFilters["Commercial"] = false; }
    });
  }

  if (activeFilters["Variable"]) {
    activeItems.push({
      label: "Variable Fonts",
      clear: () => { activeFilters["Variable"] = false; }
    });
  }

  // Multi-select moods
  const selMoods = getSelectedMoods();
  selMoods.forEach(mName => {
    activeItems.push({
      label: mName,
      clear: () => {
        selMoods.delete(mName);
        activeFilters["Mood"] = selMoods;
      }
    });
  });

  if (window.searchQuery) {
    activeItems.push({
      label: `"${window.searchQuery}"`,
      clear: () => {
        window.searchQuery = "";
        const si = document.getElementById("search-input");
        if (si) si.value = "";
      }
    });
  }

  activeItems.forEach(item => {
    const tag = document.createElement("span");
    tag.className = "active-filter-badge";
    const labelSpan = document.createElement("span");
    labelSpan.textContent = item.label;
    tag.appendChild(labelSpan);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "remove-tag-btn";
    removeBtn.setAttribute("aria-label", "Remove filter");
    removeBtn.textContent = "×";
    removeBtn.addEventListener("click", e => {
      e.stopPropagation();
      item.clear();
      setupFilters();
      renderGrid();
    });
    tag.appendChild(removeBtn);
    tagsContainer.appendChild(tag);
  });
}

function updateActiveFilterTags() {
  if (typeof renderActiveTags === "function") renderActiveTags();
  if (typeof updateClearButtonVisibility === "function") updateClearButtonVisibility();
}

function updateCategoryCounts() {
  if (typeof setupFilters === "function") setupFilters();
}

function updateClearButtonVisibility() {
  const selProviders = getSelectedProviders();
  const selLicenses = getSelectedLicenses();
  const selMoods = getSelectedMoods();

  const hasActive = selProviders.size > 0 ||
    selLicenses.size > 0 ||
    Boolean(activeFilters["Commercial"]) ||
    Boolean(activeFilters["Variable"]) ||
    activeFilters["Availability"] !== "All" ||
    Boolean(activeFilters["Style"]) ||
    selMoods.size > 0 ||
    Boolean(activeFilters["Use Case"]) ||
    Boolean(activeFilters["Favorites"]) ||
    Boolean(window.searchQuery);

  const clearBtn = document.getElementById("clear-filters-btn") || el.clearFiltersBtn;
  if (clearBtn) {
    clearBtn.style.display = hasActive ? "inline-block" : "none";
  }

  const commBtn = document.getElementById("commercial-toggle-btn");
  if (commBtn) {
    commBtn.classList.toggle("active", Boolean(activeFilters["Commercial"]));
    commBtn.setAttribute("aria-pressed", String(Boolean(activeFilters["Commercial"])));
  }
  const varBtn = document.getElementById("variable-toggle-btn");
  if (varBtn) {
    varBtn.classList.toggle("active", Boolean(activeFilters["Variable"]));
    varBtn.setAttribute("aria-pressed", String(Boolean(activeFilters["Variable"])));
  }
}

function clearAllFilters() {
  activeFilters = {
    "Provider": new Set(),
    "License": new Set(),
    "Commercial": false,
    "Variable": false,
    "Availability": "All",
    "Style": null,
    "Mood": new Set(),
    "Use Case": null,
    "Favorites": false
  };
  window.searchQuery = "";
  if (el.searchInput) el.searchInput.value = "";
  const vaultBtn = document.getElementById("vault-btn");
  if (vaultBtn) vaultBtn.classList.remove("active");
  setupFilters();
  renderGrid();
  window.FontVaultSFX?.play("deselect");
}

// ─────────────────────────────────────────────────
//  STICKY CONTROLS WITH FLUID FLIP TRANSITION
// ─────────────────────────────────────────────────
let stickyControlsInitialized = false;
let currentStickySlotState = 'row2';

function transitionPreviewCluster(toSlotName) {
  if (currentStickySlotState === toSlotName) return;
  const cluster = document.getElementById("sticky-preview-options-cluster");
  const slot1 = document.getElementById("sticky-slot-row1");
  const slot2 = document.getElementById("sticky-slot-row2");
  if (!cluster || !slot1 || !slot2) return;

  const targetSlot = toSlotName === 'row1' ? slot1 : slot2;
  if (cluster.parentElement === targetSlot) {
    currentStickySlotState = toSlotName;
    return;
  }

  // Check if preview input had focus before reparenting
  const previewInput = document.getElementById("global-preview-input");
  const hadFocus = (document.activeElement === previewInput);

  // Only animate on larger viewports where row1 has space
  const isDesktop = typeof window !== 'undefined' && window.innerWidth > 1024;
  if (!isDesktop) {
    if (slot2 && cluster.parentElement !== slot2) {
      slot2.appendChild(cluster);
    }
    currentStickySlotState = 'row2';
    if (previewInput) {
      previewInput.placeholder = 'Type to preview fonts...';
    }
    if (hadFocus && previewInput) previewInput.focus({ preventScroll: true });
    return;
  }

  // FLIP: First - capture current on-screen position
  const first = cluster.getBoundingClientRect();

  // Reset any prior inline transform before moving
  cluster.style.transition = 'none';
  cluster.style.transform = 'none';

  // Move DOM node into destination slot
  targetSlot.appendChild(cluster);
  if (previewInput) {
    previewInput.placeholder = toSlotName === 'row1' ? 'Type to preview fonts...' : 'Type here to preview text across all fonts...';
  }
  if (hadFocus && previewInput) previewInput.focus({ preventScroll: true });

  // FLIP: Last - capture resting position in destination slot
  const last = cluster.getBoundingClientRect();

  const dx = first.left - last.left;
  const dy = first.top - last.top;

  // FLIP: Invert - immediately position cluster where it was visually
  cluster.style.transform = `translate(${dx}px, ${dy}px)`;
  cluster.offsetHeight; // force synchronous layout reflow

  // FLIP: Play - animate smoothly to (0, 0)
  currentStickySlotState = toSlotName;
  requestAnimationFrame(() => {
    cluster.style.transition = 'transform 0.38s cubic-bezier(0.16, 1, 0.3, 1)';
    cluster.style.transform = 'translate(0, 0)';

    const onEnd = (e) => {
      if (e && e.target !== cluster) return;
      cluster.style.transition = '';
      cluster.style.transform = '';
      cluster.removeEventListener('transitionend', onEnd);
    };
    cluster.addEventListener('transitionend', onEnd);
  });
}

function setupStickyControls() {
  if (stickyControlsInitialized) return;
  const bar = document.getElementById("sticky-font-controls");
  const section = document.getElementById("font-library-section");
  if (!bar || !section) return;
  stickyControlsInitialized = true;

  // Filter section is non-sticky: ensure cluster remains in natural row2 slot
  bar.classList.remove("is-sticky");
  const slot2 = document.getElementById("sticky-slot-row2");
  const cluster = document.getElementById("sticky-preview-options-cluster");
  if (slot2 && cluster && cluster.parentElement !== slot2) {
    slot2.appendChild(cluster);
  }
  currentStickySlotState = 'row2';

  const previewInput = document.getElementById("global-preview-input");
  if (previewInput) {
    previewInput.placeholder = 'Type here to preview text across all fonts...';
  }
}

function setupFilters() {
  setupFilterDropdownToggles();
  setupStickyControls();

  // 1. Calculate dynamic category & provider counts (prefer full catalog stats if available)
  const catStats = apiCatalogState.stats?.categoryCounts;
  const counts = {
    all: apiCatalogState.stats?.canonicalCount || fontsData.length,
    "Sans-Serif": catStats ? (catStats["Sans-Serif"] || 0) : 0,
    "Serif": catStats ? (catStats["Serif"] || 0) : 0,
    "Display": catStats ? (catStats["Display"] || 0) : 0,
    "Monospace": catStats ? (catStats["Monospace"] || 0) : 0,
    "Script": catStats ? (catStats["Script"] || 0) : 0,
    saved: window.favoritesSet ? window.favoritesSet.size : 0
  };

  const libCounts = apiCatalogState.stats?.libraryCounts || {};
  const licCounts = apiCatalogState.stats?.licenseCounts || {};
  const moodCounts = {};

  fontsData.forEach(f => {
    if (!catStats && counts[f.style] !== undefined) counts[f.style]++;
    if (f.mood) {
      moodCounts[f.mood] = (moodCounts[f.mood] || 0) + 1;
    }
  });

  // 2. Render Category Pills Row
  const catContainer = document.getElementById("category-pills-container");
  if (catContainer) {
    catContainer.innerHTML = "";

    const categories = [
      { id: "all", label: "All", count: counts.all },
      { id: "Sans-Serif", label: "Sans-Serif", count: counts["Sans-Serif"] },
      { id: "Serif", label: "Serif", count: counts["Serif"] },
      { id: "Display", label: "Display", count: counts["Display"] },
      { id: "Monospace", label: "Monospace", count: counts["Monospace"] },
      { id: "Script", label: "Script", count: counts["Script"] },
      { id: "saved", label: "♥ Saved", count: counts.saved }
    ];

    categories.forEach(cat => {
      const pill = document.createElement("button");
      pill.type = "button";
      pill.className = "cat-pill";

      let isActive = false;
      if (cat.id === "all") {
        isActive = !activeFilters["Style"] && !activeFilters["Favorites"];
      } else if (cat.id === "saved") {
        isActive = Boolean(activeFilters["Favorites"]);
      } else {
        isActive = Boolean(activeFilters["Style"] && activeFilters["Style"].toLowerCase() === cat.id.toLowerCase() && !activeFilters["Favorites"]);
      }

      if (isActive) pill.classList.add("active");

      pill.innerHTML = `
        <span class="cat-pill-label">${cat.label}</span>
        <span class="cat-pill-count">${cat.count}</span>
      `;

      pill.addEventListener("click", () => {
        if (cat.id === "all") {
          activeFilters["Style"] = null;
          activeFilters["Favorites"] = false;
        } else if (cat.id === "saved") {
          activeFilters["Favorites"] = !activeFilters["Favorites"];
          activeFilters["Style"] = null;
        } else {
          activeFilters["Favorites"] = false;
          activeFilters["Style"] = (activeFilters["Style"] && activeFilters["Style"].toLowerCase() === cat.id.toLowerCase()) ? null : cat.id;
        }
        const vaultBtn = document.getElementById("vault-btn");
        if (vaultBtn) vaultBtn.classList.toggle("active", Boolean(activeFilters["Favorites"]));
        setupFilters();
        renderGrid();
        const isNowSelected = (cat.id === "saved" && activeFilters["Favorites"]) || (cat.id !== "all" && cat.id !== "saved" && Boolean(activeFilters["Style"]));
        window.FontVaultSFX?.play(isNowSelected ? "select" : "deselect");
      });

      catContainer.appendChild(pill);
    });
  }

  // Synchronize active highlight on mega menu cards
  document.querySelectorAll(".mega-category-card").forEach(c => {
    const cardCat = c.dataset.category;
    let isAct = false;
    if (cardCat === "all") {
      isAct = !activeFilters["Style"] && !activeFilters["Favorites"];
    } else {
      isAct = Boolean(activeFilters["Style"] && cardCat && activeFilters["Style"].toLowerCase() === cardCat.toLowerCase() && !activeFilters["Favorites"]);
    }
    c.classList.toggle("active", isAct);
  });

  // 3. Populate MULTI-SELECT Source Library Dropdown (All 18 Sources + Counts)
  const provMenu = document.getElementById("provider-dropdown-menu");
  const provVal = document.getElementById("provider-selected-val");
  const selProviders = getSelectedProviders();
  const libsList = window.FONTVAULT_LIBRARIES || [];

  if (provVal) {
    if (selProviders.size === 0) {
      provVal.textContent = "All Sources";
    } else if (selProviders.size === 1) {
      const pKey = Array.from(selProviders)[0];
      const foundLib = libsList.find(l => l.id === pKey);
      provVal.textContent = foundLib ? foundLib.name : pKey;
    } else {
      provVal.innerHTML = `${selProviders.size} Selected <span class="dropdown-count-badge">${selProviders.size}</span>`;
    }
  }

  if (provMenu) {
    provMenu.innerHTML = "";
    const headerActions = document.createElement("div");
    headerActions.className = "multiselect-header-actions";
    
    const selectAllBtn = document.createElement("button");
    selectAllBtn.type = "button";
    selectAllBtn.className = "multiselect-action-btn";
    selectAllBtn.textContent = "Select all";
    selectAllBtn.addEventListener("click", e => {
      e.stopPropagation();
      activeFilters["Provider"] = new Set(libsList.map(l => l.id));
      setupFilters();
      renderGrid();
    });

    const clearAllBtn = document.createElement("button");
    clearAllBtn.type = "button";
    clearAllBtn.className = "multiselect-action-btn";
    clearAllBtn.textContent = "Clear";
    clearAllBtn.addEventListener("click", e => {
      e.stopPropagation();
      activeFilters["Provider"] = new Set();
      setupFilters();
      renderGrid();
    });

    headerActions.appendChild(selectAllBtn);
    headerActions.appendChild(clearAllBtn);
    provMenu.appendChild(headerActions);

    libsList.forEach(item => {
      const count = libCounts[item.id] ?? 0;
      const isChecked = selProviders.has(item.id);
      const row = document.createElement("label");
      row.className = "dropdown-checkbox-item" + (isChecked ? " checked" : "");

      const input = document.createElement("input");
      input.type = "checkbox";
      input.value = item.id;
      if (isChecked) input.checked = true;

      const labelWrap = document.createElement("div");
      labelWrap.className = "checkbox-label-wrap";
      labelWrap.innerHTML = `
        <span class="custom-checkbox-box">
          <svg class="custom-checkbox-check" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </span>
        <span class="multiselect-item-name">${item.name}</span>
      `;

      const countSpan = document.createElement("span");
      countSpan.className = "multiselect-item-count";
      countSpan.textContent = count;

      input.addEventListener("change", e => {
        e.stopPropagation();
        if (input.checked) selProviders.add(item.id);
        else selProviders.delete(item.id);
        activeFilters["Provider"] = selProviders;
        setupFilters();
        renderGrid();
        window.FontVaultSFX?.play(input.checked ? "check" : "uncheck");
      });

      row.appendChild(input);
      row.appendChild(labelWrap);
      row.appendChild(countSpan);
      provMenu.appendChild(row);
    });
  }

  // 3B. Populate MULTI-SELECT License Dropdown
  const licMenu = document.getElementById("license-dropdown-menu");
  const licVal = document.getElementById("license-selected-val");
  const selLicenses = getSelectedLicenses();
  const licList = window.FONTVAULT_LICENSE_FILTERS || [];

  if (licVal) {
    if (selLicenses.size === 0) {
      licVal.textContent = "All Licenses";
    } else if (selLicenses.size === 1) {
      const lKey = Array.from(selLicenses)[0];
      const foundLic = licList.find(l => l.id === lKey);
      licVal.textContent = foundLic ? foundLic.name : lKey;
    } else {
      licVal.innerHTML = `${selLicenses.size} Selected <span class="dropdown-count-badge">${selLicenses.size}</span>`;
    }
  }

  if (licMenu) {
    licMenu.innerHTML = "";
    const headerActions = document.createElement("div");
    headerActions.className = "multiselect-header-actions";
    const clearLicBtn = document.createElement("button");
    clearLicBtn.type = "button";
    clearLicBtn.className = "multiselect-action-btn";
    clearLicBtn.textContent = "Clear";
    clearLicBtn.addEventListener("click", e => {
      e.stopPropagation();
      activeFilters["License"] = new Set();
      setupFilters();
      renderGrid();
    });
    headerActions.appendChild(clearLicBtn);
    licMenu.appendChild(headerActions);

    licList.forEach(item => {
      const count = licCounts[item.id] ?? 0;
      const isChecked = selLicenses.has(item.id);
      const row = document.createElement("label");
      row.className = "dropdown-checkbox-item" + (isChecked ? " checked" : "");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.value = item.id;
      if (isChecked) input.checked = true;
      const labelWrap = document.createElement("div");
      labelWrap.className = "checkbox-label-wrap";
      labelWrap.innerHTML = `
        <span class="custom-checkbox-box">
          <svg class="custom-checkbox-check" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </span>
        <span class="multiselect-item-name">${item.name}</span>
      `;
      const countSpan = document.createElement("span");
      countSpan.className = "multiselect-item-count";
      countSpan.textContent = count;
      input.addEventListener("change", e => {
        e.stopPropagation();
        if (input.checked) selLicenses.add(item.id);
        else selLicenses.delete(item.id);
        activeFilters["License"] = selLicenses;
        setupFilters();
        renderGrid();
        window.FontVaultSFX?.play(input.checked ? "check" : "uncheck");
      });
      row.appendChild(input);
      row.appendChild(labelWrap);
      row.appendChild(countSpan);
      licMenu.appendChild(row);
    });
  }

  // Bind Commercial & Variable quick toggles once
  const commBtn = document.getElementById("commercial-toggle-btn");
  if (commBtn && !commBtn.dataset.bound) {
    commBtn.dataset.bound = "true";
    commBtn.addEventListener("click", () => {
      activeFilters["Commercial"] = !activeFilters["Commercial"];
      setupFilters();
      renderGrid();
      window.FontVaultSFX?.play(activeFilters["Commercial"] ? "select" : "deselect");
    });
  }
  const varBtn = document.getElementById("variable-toggle-btn");
  if (varBtn && !varBtn.dataset.bound) {
    varBtn.dataset.bound = "true";
    varBtn.addEventListener("click", () => {
      activeFilters["Variable"] = !activeFilters["Variable"];
      setupFilters();
      renderGrid();
      window.FontVaultSFX?.play(activeFilters["Variable"] ? "select" : "deselect");
    });
  }

  // 4. Populate MULTI-SELECT Mood Dropdown
  const moodMenu = document.getElementById("mood-dropdown-menu");
  const moodVal = document.getElementById("mood-selected-val");
  const selMoods = getSelectedMoods();

  if (moodVal) {
    if (selMoods.size === 0) {
      moodVal.textContent = "All Moods";
    } else if (selMoods.size === 1) {
      moodVal.textContent = Array.from(selMoods)[0];
    } else {
      moodVal.innerHTML = `${selMoods.size} Selected <span class="dropdown-count-badge">${selMoods.size}</span>`;
    }
  }

  if (moodMenu) {
    moodMenu.innerHTML = "";
    // Header actions
    const headerActions = document.createElement("div");
    headerActions.className = "multiselect-header-actions";

    const selectAllBtn = document.createElement("button");
    selectAllBtn.type = "button";
    selectAllBtn.className = "multiselect-action-btn";
    selectAllBtn.textContent = "Select all";
    const moodOptions = ["Modern", "Playful", "Elegant", "Bold", "Minimal", "Formal", "Vintage"];
    selectAllBtn.addEventListener("click", e => {
      e.stopPropagation();
      activeFilters["Mood"] = new Set(moodOptions);
      setupFilters();
      renderGrid();
    });

    const clearAllBtn = document.createElement("button");
    clearAllBtn.type = "button";
    clearAllBtn.className = "multiselect-action-btn";
    clearAllBtn.textContent = "Clear";
    clearAllBtn.addEventListener("click", e => {
      e.stopPropagation();
      activeFilters["Mood"] = new Set();
      setupFilters();
      renderGrid();
    });

    headerActions.appendChild(selectAllBtn);
    headerActions.appendChild(clearAllBtn);
    moodMenu.appendChild(headerActions);

    moodOptions.forEach(m => {
      const isChecked = selMoods.has(m);
      const row = document.createElement("label");
      row.className = "dropdown-checkbox-item" + (isChecked ? " checked" : "");

      const input = document.createElement("input");
      input.type = "checkbox";
      input.value = m;
      if (isChecked) input.checked = true;

      const labelWrap = document.createElement("div");
      labelWrap.className = "checkbox-label-wrap";
      labelWrap.innerHTML = `
        <span class="custom-checkbox-box">
          <svg class="custom-checkbox-check" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </span>
        <span class="multiselect-item-name">${m}</span>
      `;

      const countSpan = document.createElement("span");
      countSpan.className = "multiselect-item-count";
      countSpan.textContent = moodCounts[m] || 0;

      input.addEventListener("change", e => {
        e.stopPropagation();
        if (input.checked) {
          selMoods.add(m);
        } else {
          selMoods.delete(m);
        }
        activeFilters["Mood"] = selMoods;
        setupFilters();
        renderGrid();
        window.FontVaultSFX?.play(input.checked ? "check" : "uncheck");
      });

      row.appendChild(input);
      row.appendChild(labelWrap);
      row.appendChild(countSpan);
      moodMenu.appendChild(row);
    });
  }

  // 5. Connect Clear All button
  const clearBtn = document.getElementById("clear-filters-btn");
  if (clearBtn && !clearBtn.dataset.bound) {
    clearBtn.dataset.bound = "true";
    clearBtn.addEventListener("click", clearAllFilters);
  }

  renderActiveTags();
  updateResultsCounter();
  updateClearButtonVisibility();
}

// ─────────────────────────────────────────────────
//  MOCKUP HTML
// ─────────────────────────────────────────────────
function getSafeFontFamily(font) {
  const raw = font?.cssFamily || `'${font?.name || "Inter"}'`;
  return String(raw).replace(/"/g, "'");
}

function getMockupHTML(font) {
  loadExternalFont(font);
  const fam = getSafeFontFamily(font);
  const titleText = globalPreviewText || font.name;
  const designerText = font.designer || font.foundry || 'Independent';

  // Deterministic hues based on font ID for the holographic glow
  let hash = 0;
  for (let i = 0; i < font.id.length; i++) hash = font.id.charCodeAt(i) + ((hash << 5) - hash);
  const hue1 = Math.abs(hash) % 360;
  const hue2 = (hue1 + 120) % 360;

  return `
    <div class="card-mockup" style="position:relative; display:flex;flex-direction:column;justify-content:center;align-items:center;padding:2rem; overflow:hidden; min-height:220px; border-bottom:1px solid var(--border-grey); width:100%; max-width:100%; box-sizing:border-box;">
      
      <!-- Holographic Glows -->
      <div class="glow-orb" style="position:absolute; top:-30%; left:-10%; width:80%; height:80%; background: radial-gradient(circle, hsl(${hue1}, 100%, 75%) 0%, transparent 70%); opacity: 0.5; filter: blur(30px); z-index: 0;"></div>
      <div class="glow-orb" style="position:absolute; bottom:-30%; right:-10%; width:80%; height:80%; background: radial-gradient(circle, hsl(${hue2}, 100%, 75%) 0%, transparent 70%); opacity: 0.5; filter: blur(30px); z-index: 0;"></div>
      
      <!-- Futuristic Grid/Dots -->
      <div style="position:absolute; inset:0; background-image: radial-gradient(rgba(128,128,128,0.2) 1px, transparent 1px); background-size: 15px 15px; z-index: 0;"></div>

      <!-- Glassmorphic Plate -->
      <div class="futuristic-glass" style="position:relative; z-index:2; display:flex; flex-direction:column; align-items:center; justify-content:center; width:100%; max-width:100%; box-sizing:border-box; padding:1.5rem 1rem; overflow:hidden;">
        
        <!-- Tech Corner Accents -->
        <div class="tech-corner" style="top: 10px; left: 10px; border-top-width: 2px; border-left-width: 2px;"></div>
        <div class="tech-corner" style="top: 10px; right: 10px; border-top-width: 2px; border-right-width: 2px;"></div>
        <div class="tech-corner" style="bottom: 10px; left: 10px; border-bottom-width: 2px; border-left-width: 2px;"></div>
        <div class="tech-corner" style="bottom: 10px; right: 10px; border-bottom-width: 2px; border-right-width: 2px;"></div>
        
        <div class="mockup-preview-text futuristic-text" style="font-family:${fam},sans-serif; font-size:clamp(1.4rem,5vw,2.6rem); line-height:1.1; text-align:center; z-index:3; max-width:100%; overflow:hidden; word-break:break-word;">
          ${titleText}
        </div>
        
        <div class="futuristic-designer" style="font-family:var(--font-mono); font-size:0.7rem; margin-top:1.2rem; letter-spacing:0.2em; text-transform:uppercase; font-weight:700; z-index:3; padding: 4px 10px; border-radius: 20px;">
          <span style="opacity:0.4; margin-right:4px;">SYS.</span>${designerText}
        </div>
      </div>
    </div>
  `;
}

// ─────────────────────────────────────────────────
//  FILTERING
// ─────────────────────────────────────────────────
function getFilteredFonts() {
  const selProviders = getSelectedProviders();
  const selLicenses = getSelectedLicenses();
  const selMoods = getSelectedMoods();

  const filtered = fontsData.filter(font => {
    if (activeFilters["Favorites"] && !window.favoritesSet.has(font.id)) return false;
    if (window.searchQuery) {
      const q = window.searchQuery.toLowerCase();
      const tagsStr = Array.isArray(font.tags) ? font.tags.join(' ') : (font.tags || '');
      const srcStr = Array.isArray(font.sources) ? font.sources.map(s => s.sourceName).join(' ') : '';
      const match = [font.name, font.designer, font.foundry, font.style, font.provider, font.primarySourceId, font.mood, font.useCase, tagsStr, srcStr]
        .some(v => v && String(v).toLowerCase().includes(q));
      if (!match) return false;
    }
    if (selProviders.size > 0) {
      const fSources = Array.isArray(font.sources) && font.sources.length
        ? font.sources.map(s => s.sourceId)
        : [font.primarySourceId || font.provider];
      if (!fSources.some(s => selProviders.has(s))) return false;
    }
    if (selLicenses.size > 0) {
      const spdx = font.license?.spdx || '';
      if (!selLicenses.has(spdx)) return false;
    }
    if (activeFilters["Commercial"] && font.license?.commercialUse !== true) return false;
    if (activeFilters["Variable"] && !font.isVariable) return false;

    if (activeFilters["Availability"] !== "All") {
      if (activeFilters["Availability"] === "Custom") {
        if (font.provider !== "custom" && font.primarySourceId !== "custom") return false;
      } else {
        if (font.availability !== activeFilters["Availability"]) return false;
      }
    }
    if (activeFilters["Style"] && (!font.style || font.style.trim().toLowerCase() !== activeFilters["Style"].trim().toLowerCase())) return false;

    if (selMoods.size > 0 && (!font.mood || !selMoods.has(font.mood))) return false;
    if (activeFilters["Use Case"] && font.useCase !== activeFilters["Use Case"]) return false;
    return true;
  });

  return filtered;
}

// ─────────────────────────────────────────────────
//  FONT CARD & SCROLL ANIMATION
// ─────────────────────────────────────────────────
// Preload card font CSS right before entering the viewport to avoid eager off-screen font requests
const cardFontMap = new WeakMap();
const fontPreloadObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const font = cardFontMap.get(entry.target);
      if (font && font.previewAllowed !== false) loadExternalFont(font);
      observer.unobserve(entry.target);
    }
  });
}, { root: null, rootMargin: '300px 0px', threshold: 0 });

const cardObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach(entry => {
    if (!entry.isIntersecting && entry.boundingClientRect.top > (window.innerHeight || 900)) return;
    entry.target.classList.add('in-view');
    observer.unobserve(entry.target);
  });
}, { root: null, rootMargin: '80px 0px', threshold: 0.01 });

function appendFontCard(font, delay, index) {
  const sourceId = font.primarySourceId || font.provider || 'custom';
  const providerLabel = window.getFontSourceLabel ? window.getFontSourceLabel(sourceId) : sourceId.toUpperCase();
  const isInCompare = compareSet.has(font.id);
  const licSpdx = font.license?.spdx || font.availability || 'Free';
  const isCommercial = font.license?.commercialUse === true;
  const canPreview = font.previewAllowed !== false;
  const canProxy = font.proxyAllowed === true;
  const canDownload = font.downloadAllowed !== false;
  const sourceCount = Array.isArray(font.sources) ? font.sources.length : 1;

  const card = document.createElement("div");
  card.className = "font-card" + (!canPreview ? " is-metadata-only" : "");
  card.setAttribute("aria-label", `${font.name}, ${font.style}, ${licSpdx}`);
  card.style.transitionDelay = `${(delay % 3) * 45}ms`;

  if (canPreview) {
    cardFontMap.set(card, font);
    fontPreloadObserver.observe(card);
  }
  const fam = canPreview ? getSafeFontFamily(font) : "var(--font-display)";
  const titleText = globalPreviewText || font.name;
  const inFavorites = window.favoritesSet.has(font.id);
  const currentGlobalSize = document.getElementById("font-size-slider")?.value || 120;
  const rankStr = `No. ${String(index || 1).padStart(3, '0')}`;

  const actionBtnHtml = (font.downloadUrl && font.downloadUrl !== '#')
    ? (canProxy
        ? `<button class="card-download-btn" id="dl-btn-${font.id}" title="Download ${font.name}" onclick="event.stopPropagation(); downloadFont('${font.id}', '${font.downloadUrl}', '${font.name}', '${font.format || 'woff2'}')">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none;flex-shrink:0;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            <span class="dl-count" id="dl-count-${font.id}">${font.downloadCount > 0 ? formatDownloadCount(font.downloadCount) : 'DOWNLOAD'}</span>
          </button>`
        : `<a class="card-download-btn card-external-btn" href="${font.downloadUrl}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation();" title="${canDownload ? 'Official Download' : 'View on Official Source'}">
            <span>${canDownload ? 'OFFICIAL DL ↗' : 'VIEW SOURCE ↗'}</span>
          </a>`)
    : '';

  card.innerHTML = `
    <!-- GRID VIEW SPECIFIC HEADER (Shown only in grid layout active) -->
    <div class="grid-card-header" style="display: none; justify-content: space-between; align-items: center; width: 100%;">
      <span class="grid-card-rank" style="font-family: var(--font-mono); font-size: 11px; font-weight: 500; color: var(--fp-subtle, #475569); letter-spacing: 0.08em;">${rankStr}</span>
      <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
        ${font.isVariable ? '<span class="grid-card-badge var-pill">VAR</span>' : ''}
        <span class="grid-card-badge ${isCommercial ? 'free' : ''}" title="${font.license?.label || font.availability}">${licSpdx}</span>
        <button class="favorite-add-btn ${inFavorites ? 'active' : ''}" title="${inFavorites ? 'Remove from Vault' : 'Save to Vault'}" data-id="${font.id}" onclick="event.stopPropagation(); toggleFavorite('${font.id}', this)" style="background:none; border:none; cursor:pointer; color:${inFavorites ? 'var(--signal-red)' : 'var(--text-secondary)'}; padding:0; display:flex; align-items:center; transition: color 0.2s;">
          <svg class="heart-icon" width="14" height="14" viewBox="0 0 24 24" fill="${inFavorites ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="pointer-events: none;">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
          </svg>
        </button>
      </div>
    </div>

    <!-- Top Row: Name and Meta (List View) -->
    <div class="card-header-row">
      <span class="font-name-label" style="font-family:${fam},var(--font-display); font-size:1.2rem; opacity: 1; text-transform: none; letter-spacing: normal;">${font.name}</span>
      <div class="card-meta-right">
        <!-- Card-specific size slider -->
        <div class="card-size-slider-wrap" style="display: flex; align-items: center; gap: 0.4rem; margin-right: 1.2rem; font-family: var(--font-mono); font-size: 0.65rem;" onclick="event.stopPropagation();">
          <span style="color: var(--fp-subtle, #475569);">SIZE</span>
          <input type="range" class="card-size-slider" min="20" max="200" value="${currentGlobalSize}" style="width: 60px; cursor: pointer; height: 3px; accent-color: var(--signal-red);" oninput="updateCardFontSize(this, '${font.id}')">
          <div style="display: flex; align-items: center; gap: 0.15rem;">
            <input type="number" class="card-size-input" value="${currentGlobalSize}" min="20" max="200" style="width: 30px; background: transparent; border: none; border-bottom: 1px dashed var(--border-grey); color: inherit; font-family: var(--font-mono); font-size: 0.65rem; text-align: right;" oninput="updateCardFontSizeFromInput(this, '${font.id}')" onblur="finalizeCardFontSizeFromInput(this, '${font.id}')" onchange="finalizeCardFontSizeFromInput(this, '${font.id}')">
            <span style="color: var(--fp-subtle, #475569);">px</span>
            <span class="card-size-reset size-reset-btn" style="margin-left: 0.3rem; display: none;" onclick="resetCardFontSize(this, '${font.id}')">Reset</span>
          </div>
        </div>
        <span class="meta-item">${font.stylesCount || 1} Style${(font.stylesCount || 1) > 1 ? 's' : ''}</span>
        <span class="meta-item">${font.isVariable ? 'Variable' : 'Static'}</span>
        <span class="meta-item availability-badge ${isCommercial ? 'free' : ''}" title="${font.license?.label || font.availability}">${licSpdx}</span>
        
        <button class="favorite-add-btn ${inFavorites ? 'active' : ''}" title="${inFavorites ? 'Remove from Vault' : 'Save to Vault'}" data-id="${font.id}" onclick="event.stopPropagation(); toggleFavorite('${font.id}', this)" style="background:none; border:none; cursor:pointer; color:${inFavorites ? 'var(--signal-red)' : 'var(--text-secondary)'}; padding:0; display:flex; align-items:center;">
          <svg class="heart-icon" width="16" height="16" viewBox="0 0 24 24" fill="${inFavorites ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events: none;">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
          </svg>
        </button>
        <button class="compare-add-btn ${isInCompare ? 'in-compare' : ''}" title="${isInCompare ? 'Remove from compare' : 'Add to compare'}" data-id="${font.id}">
          ${isInCompare ? '✕ COMPARE' : '+ COMPARE'}
        </button>
      </div>
    </div>

    <!-- Center Row: Huge Preview Text -->
    <div class="card-body-row">
      <div class="huge-preview-text" contenteditable="${canPreview ? 'true' : 'false'}" spellcheck="false" data-font-name="${font.name.replace(/"/g,'&quot;')}" style="font-family:${fam},sans-serif; font-weight:var(--preview-font-weight, 400);">
        ${titleText}
      </div>
      ${!canPreview ? '<span class="preview-restricted-note">Metadata Only · Preview at Official Source</span>' : ''}
    </div>

    <!-- Bottom Row: Foundry and View Family (List View) -->
    <div class="card-footer-row">
      <span class="foundry-label">by ${font.foundry || font.designer || 'Independent'} &middot; <span style="color: var(--fp-subtle, #475569); font-family:var(--font-mono);">${providerLabel}${sourceCount > 1 ? ` +${sourceCount - 1}` : ''}</span></span>
      <div class="card-footer-right" style="display:flex; align-items:center; gap:1rem;">
        ${(font.provider === 'custom' && font.id.startsWith('preview-')) ? `
          <button class="custom-font-delete-btn" title="Remove preview font" onclick="event.stopPropagation(); removeCustomFont('${font.id}')" style="background:none; border:none; cursor:pointer; color:var(--signal-red); font-family:var(--font-mono); font-size:10px; font-weight:700;">
            ✕ REMOVE PREVIEW
          </button>
        ` : ''}
        ${actionBtnHtml}
        <a class="view-family-hover-btn" href="/fonts/${font.id}" data-font-id="${font.id}" data-font-name="${font.name.replace(/"/g,'&quot;')}">
          VIEW FAMILY
        </a>
      </div>
    </div>

    <!-- GRID VIEW SPECIFIC FOOTER (Shown only in grid layout active) -->
    <div class="grid-card-footer" style="display: none; width: 100%; flex-direction: column; gap: 4px;">
      <p class="grid-card-name" style="font-family:${fam},var(--font-display); font-size: 14px; font-weight: 600; color: var(--near-black); margin-bottom: 2px;">${font.name}</p>
      <p class="grid-card-foundry" style="font-size: 11px; color: var(--fp-subtle, #475569); margin-bottom: 10px;">by ${font.foundry || font.designer || 'Independent'} &middot; <span style="font-family:var(--font-mono); font-size:10px;">${providerLabel}${sourceCount > 1 ? ` (+${sourceCount - 1})` : ''}</span></p>
      <div class="grid-card-tags-row" style="display: flex; gap: 5px; flex-wrap: wrap;">
        <span class="grid-card-tag" style="font-family: var(--font-mono); font-size: 9px; text-transform: uppercase; color: var(--fp-muted, #344256); background: var(--trending-tag-bg); border: 0.5px solid var(--trending-tag-border); padding: 2px 8px; border-radius: 20px; letter-spacing: 0.04em;">${font.style || 'Sans-Serif'}</span>
        ${font.isVariable ? `<span class="grid-card-tag" style="font-family: var(--font-mono); font-size: 9px; text-transform: uppercase; color: var(--signal-red); background: rgba(235, 68, 50, 0.08); border: 0.5px solid rgba(235, 68, 50, 0.3); padding: 2px 8px; border-radius: 20px;">Variable</span>` : ''}
        ${(font.tags || []).slice(0, 2).map(t => `<span class="grid-card-tag" style="font-family: var(--font-mono); font-size: 9px; text-transform: uppercase; color: var(--fp-muted, #344256); background: var(--trending-tag-bg); border: 0.5px solid var(--trending-tag-border); padding: 2px 8px; border-radius: 20px; letter-spacing: 0.04em;">${t}</span>`).join('')}
      </div>
    </div>
    <!-- Hover CTA (Grid view only) -->
    <span class="grid-card-cta" style="display: none; position: absolute; bottom: 1.5rem; right: 1.5rem; font-family: var(--font-mono); font-size: 11px; color: var(--signal-red); opacity: 0; transition: opacity 0.2s; font-weight: 600; pointer-events: none;">Preview &rarr;</span>
  `;

  // Compare add/remove button
  const compareBtn = card.querySelector(".compare-add-btn");
  if (compareBtn) {
    compareBtn.addEventListener("click", e => {
      e.stopPropagation();
      toggleCompare(font.id);
    });
  }

  // Prevent click propagation on View Family hover button
  const viewFamilyBtn = card.querySelector(".view-family-hover-btn");
  if (viewFamilyBtn) {
    viewFamilyBtn.addEventListener("click", e => {
      e.stopPropagation();
    });
  }

  // Navigation on card click when in grid view
  card.addEventListener("click", e => {
    const grid = document.getElementById("font-grid");
    if (grid && grid.classList.contains("layout-grid-active")) {
      // Don't trigger navigation if user clicked inside form controls or buttons
      if (e.target.closest("button") || e.target.closest("input") || e.target.closest("a") || e.target.closest("[contenteditable]")) {
        return;
      }
      openDetailPanel(font);
    }
  });

  // Inline editing on card preview text
  const previewTextEl = card.querySelector(".huge-preview-text");
  if (previewTextEl) {
    // Click: prevent navigation to detail panel, let browser place cursor and select text naturally
    previewTextEl.addEventListener("click", e => {
      e.stopPropagation();
    });
    // Enter key: commit and exit
    previewTextEl.addEventListener("keydown", e => {
      if (e.key === "Enter") {
        e.preventDefault();
        previewTextEl.blur();
      }
    });
    // Blur: restore font name if cleared
    previewTextEl.addEventListener("blur", () => {
      if (!globalPreviewText) {
        const fontName = previewTextEl.dataset.fontName;
        if (!previewTextEl.textContent.trim()) {
          previewTextEl.textContent = fontName;
        }
      }
    });
  }

  el.fontGrid.appendChild(card);
  
  // Observe for scroll animation
  cardObserver.observe(card);
}

// ─────────────────────────────────────────────────
//  SUPABASE CLIENT
// ─────────────────────────────────────────────────
let supabaseClient = null;
function getSupabase() {
  const url = window.SUPABASE_URL;
  const key = window.SUPABASE_ANON_KEY;
  if (!url || !key || url.includes("alvarlzjtdmkvbxehppt.supabase.co")) {
    return null;
  }
  if (!supabaseClient && window.supabase) {
    supabaseClient = window.supabase.createClient(url, key);
  }
  return supabaseClient;
}

// ─────────────────────────────────────────────────
//  LOAD CUSTOM FONTS FROM SUPABASE
// ─────────────────────────────────────────────────
async function loadCustomFontsFromSupabase() {
  const sb = getSupabase();
  if (!sb) return;

  try {
    const { data, error } = await sb.from('custom_fonts').select('*').order('created_at', { ascending: false });
    if (error) { console.warn('Supabase fetch error:', error.message); return; }
    if (!data || data.length === 0) return;

    data.forEach(row => {
      // Register @font-face using the public URL from Supabase Storage
      const style = document.createElement('style');
      style.textContent = `@font-face { font-family: '${row.css_family}'; src: url('${row.public_url}') format('${row.format}'); font-display: swap; }`;
      document.head.appendChild(style);

      const fontObj = {
        id: row.id,
        name: row.name,
        provider: 'custom',
        designer: row.designer || 'Self-Uploaded File',
        foundry: row.foundry || row.file_name,
        year: new Date(row.created_at).getFullYear().toString(),
        stylesCount: row.styles_count || 1,
        languages: ['Latin'],
        description: `Custom uploaded font: ${row.file_name}`,
        availability: 'Custom',
        mood: 'Modern',
        useCase: 'Web',
        style: row.style || 'Sans-Serif',
        language: 'Latin',
        downloadUrl: row.public_url,
        downloadCount: row.download_count || 0,
        price: 'Free',
        fileSize: row.file_size || '—',
        cssFamily: `'${row.css_family}'`,
        format: row.format,
        storagePath: row.storage_path,
        pairsWith: []
      };

      // Prepend so custom fonts appear first
      if (!fontsData.find(f => f.id === row.id)) {
        fontsData.unshift(fontObj);
      }
    });

    renderGrid(true);
  } catch (err) {
    console.warn('Failed to load custom fonts from Supabase:', err);
  }
}

// ─────────────────────────────────────────────────
//  DYNAMIC DRAG-AND-DROP FONT UPLOADER (LOCAL PREVIEW ONLY)
//  Fonts dropped here are previewed temporarily in this session only.
//  They are NOT uploaded to the server or saved to the database.
//  Permanent fonts are managed via the Admin Dashboard.
// ─────────────────────────────────────────────────
function handleFontFile(file) {
  const name = file.name;
  const ext = name.substring(name.lastIndexOf('.')).toLowerCase();
  if (!['.ttf', '.otf', '.woff', '.woff2'].includes(ext)) {
    window.FontVaultSFX?.play("error");
    alert('Please upload a valid font file (.ttf, .otf, .woff, .woff2)');
    return;
  }

  window.FontVaultSFX?.play("drop");
  const cleanName = name.substring(0, name.lastIndexOf('.')).replace(/[_-]/g, ' ').trim();
  const fontId = `preview-${Date.now()}`;
  const format = ext === '.ttf' ? 'truetype' : (ext === '.otf' ? 'opentype' : (ext === '.woff' ? 'woff' : 'woff2'));

  // Show loading state
  const uploaderCard = document.getElementById('font-uploader-card');
  const dropzone = uploaderCard?.querySelector('.uploader-dropzone');
  const originalHTML = dropzone?.innerHTML;
  if (dropzone) dropzone.innerHTML = `<p style="font-family:var(--font-mono);font-size:0.75rem;color:var(--signal-red);animation:pulse 1.5s infinite;">LOADING PREVIEW...</p>`;

  const loadingLoop = window.FontVaultSFX?.startLoop("loading");

  // Read file locally using FileReader — no network request, no database
  const reader = new FileReader();
  reader.onload = function(e) {
    loadingLoop?.stop();
    const dataUrl = e.target.result;

    // Register @font-face directly from local data URL
    const styleEl = document.createElement('style');
    styleEl.textContent = `@font-face { font-family: '${cleanName}'; src: url('${dataUrl}') format('${format}'); font-display: swap; }`;
    document.head.appendChild(styleEl);

    const newFont = {
      id: fontId,
      name: cleanName + ' (Preview)',
      provider: 'custom',
      designer: 'Local Preview',
      foundry: 'Temporary — this session only',
      year: new Date().getFullYear().toString(),
      stylesCount: 1,
      languages: ['Latin'],
      description: `Local preview of ${name}. Not saved to the database.`,
      availability: 'Preview',
      mood: 'Modern',
      useCase: 'Web',
      style: 'Sans-Serif',
      language: 'Latin',
      downloadUrl: dataUrl,
      price: 'Free',
      fileSize: `${Math.round(file.size / 1024)} KB`,
      cssFamily: `'${cleanName}'`,
      format: format,
      pairsWith: []
    };

    fontsData.unshift(newFont);
    renderGrid(true);
    window.FontVaultSFX?.play("success");

    // Scroll to and highlight the new preview card
    setTimeout(() => {
      const allCards = el.fontGrid?.querySelectorAll('.font-card');
      const newCard = allCards?.[0]; // unshifted so it's first
      if (newCard) {
        newCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
        newCard.style.outline = '2px solid var(--signal-red)';
        setTimeout(() => { newCard.style.outline = 'none'; }, 2000);
      }
    }, 300);

    // Restore dropzone
    if (dropzone && originalHTML) dropzone.innerHTML = originalHTML;
  };

  reader.onerror = function() {
    loadingLoop?.stop();
    window.FontVaultSFX?.play("error");
    alert('Failed to read font file. Please try again.');
    if (dropzone && originalHTML) dropzone.innerHTML = originalHTML;
  };

  reader.readAsDataURL(file);
}

function setupFontUploader() {
  const card = document.getElementById("font-uploader-card");
  const input = document.getElementById("hidden-font-input");
  if (!card || !input) return;

  // Prevent document-level drag interference (browser won't navigate away on drop)
  ["dragenter", "dragover", "dragleave", "drop"].forEach(eventName => {
    document.addEventListener(eventName, e => e.preventDefault(), false);
  });

  let isDragging = false; // track drag state to avoid card click firing after a drop

  // Click on card opens file browser — but only when NOT ending a drag
  card.addEventListener("click", (e) => {
    if (isDragging) return;
    input.click();
  });

  input.addEventListener("change", e => {
    if (e.target.files.length > 0) {
      handleFontFile(e.target.files[0]);
    }
  });

  const dropzone = card.querySelector(".uploader-dropzone");
  if (!dropzone) return;

  dropzone.addEventListener("dragenter", e => {
    e.preventDefault();
    e.stopPropagation();
    isDragging = true;
    dropzone.classList.add("dragover");
  }, false);

  dropzone.addEventListener("dragover", e => {
    e.preventDefault();
    e.stopPropagation();
    isDragging = true;
    dropzone.classList.add("dragover");
  }, false);

  dropzone.addEventListener("dragleave", e => {
    e.preventDefault();
    e.stopPropagation();
    dropzone.classList.remove("dragover");
  }, false);

  dropzone.addEventListener("drop", e => {
    e.preventDefault();
    e.stopPropagation();
    dropzone.classList.remove("dragover");
    const files = e.dataTransfer?.files;
    if (files && files.length > 0) {
      handleFontFile(files[0]);
    }
    // Reset isDragging after a tick so the card click doesn't fire
    setTimeout(() => { isDragging = false; }, 100);
  }, false);
}

function appendUploaderCard() {
  const card = document.createElement("div");
  card.className = "font-card uploader-card";
  card.id = "font-uploader-card";
  card.innerHTML = `
    <!-- Top Row: Name and Meta -->
    <div class="card-header-row">
      <span class="font-name-label" style="font-family:var(--font-body); font-size:1.1rem; opacity: 1; text-transform: none; letter-spacing: normal;">Drag & Drop Font</span>
      <div class="card-meta-right">
        <span class="meta-item">SELF-HOSTED PREVIEW</span>
      </div>
    </div>

    <!-- Center Row: Dropzone UI -->
    <div class="card-body-row uploader-dropzone" style="display:flex; flex-direction:column; justify-content:center; align-items:center; border:2px dashed var(--border-grey); border-radius:12px; background:rgba(255,255,255,0.01); transition: all 0.3s ease; cursor: pointer; padding: 1.5rem; width:100%; height:100%; box-sizing:border-box;">
      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--text-secondary); margin-bottom:0.5rem; transition: transform 0.3s ease;">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
        <polyline points="17 8 12 3 7 8"></polyline>
        <line x1="12" y1="3" x2="12" y2="15"></line>
      </svg>
      <span class="uploader-title" style="font-family:var(--font-mono); font-size:var(--ts-xs); font-weight:700; text-transform:uppercase; letter-spacing:0.1em; color:var(--near-black);">Drop Custom Font</span>
      <span class="uploader-subtitle" style="font-size:0.7rem; color:#888; margin-top:0.2rem; text-align:center;">Drag & Drop or Click to Browse</span>
      <input type="file" id="hidden-font-input" accept=".ttf,.otf,.woff,.woff2" style="display:none;">
    </div>

    <!-- Bottom Row: Info -->
    <div class="card-footer-row">
      <span class="foundry-label">Render any local font (.ttf, .otf, .woff2) instantly on the main grid</span>
    </div>
  `;
  el.fontGrid.appendChild(card);
  setupFontUploader();
}

// ─────────────────────────────────────────────────
//  GRID RENDER
// ─────────────────────────────────────────────────
let currentRenderLimit = 18;

async function renderGrid(resetLimit = true) {
  if (!el.fontGrid) return;
  if (resetLimit) {
    currentRenderLimit = 18;
    apiCatalogState.page = 1;
    apiCatalogState.items = [];
  } else {
    apiCatalogState.page += 1;
  }

  const selProviders = getSelectedProviders();
  const selLicenses = getSelectedLicenses();
  const selMoods = getSelectedMoods();
  const hasFiltersActive = Boolean(
    window.searchQuery ||
    selProviders.size > 0 ||
    selLicenses.size > 0 ||
    activeFilters["Commercial"] ||
    activeFilters["Variable"] ||
    activeFilters["Style"] ||
    selMoods.size > 0 ||
    activeFilters["Use Case"] ||
    activeFilters["Favorites"] ||
    (activeFilters["Availability"] && activeFilters["Availability"] !== "All")
  );

  // Use zero-cost serverless pagination /api/fonts when available and not in local Favorites vault mode
  if (apiCatalogState.available && !activeFilters["Favorites"]) {
    if (apiCatalogState.abortController) {
      try { apiCatalogState.abortController.abort(); } catch (_) {}
    }
    const controller = new AbortController();
    apiCatalogState.abortController = controller;
    apiCatalogState.loading = true;
    updateResultsCounter();
    const reqToken = ++apiCatalogState.requestToken;
    try {
      const params = new URLSearchParams();
      params.set('page', String(apiCatalogState.page));
      params.set('limit', '24');
      if (window.searchQuery) params.set('q', window.searchQuery);
      if (selProviders.size > 0) params.set('source', Array.from(selProviders).join(','));
      if (selLicenses.size > 0) params.set('license', Array.from(selLicenses).join(','));
      if (activeFilters["Commercial"]) params.set('commercial', 'true');
      if (activeFilters["Variable"]) params.set('variable', 'true');
      if (activeFilters["Style"]) params.set('style', activeFilters["Style"]);
      if (selMoods.size > 0) params.set('mood', Array.from(selMoods).join(','));
      if (activeFilters["Use Case"]) params.set('useCase', activeFilters["Use Case"]);
      if (activeFilters["Availability"] && activeFilters["Availability"] !== "All") {
        params.set('availability', activeFilters["Availability"]);
      }

      const resp = await fetch(`/api/fonts?${params.toString()}`, { signal: controller.signal });
      if (resp.ok && (resp.headers.get('content-type') || '').includes('json')) {
        const data = await resp.json();
        if (reqToken !== apiCatalogState.requestToken) return; // stale request superseded
        apiCatalogState.loading = false;

        if (data.stats) apiCatalogState.stats = data.stats;
        apiCatalogState.total = data.total ?? 0;
        apiCatalogState.catalogTotal = data.catalogTotal ?? apiCatalogState.total;
        registerLoadedFonts(data.items);

        if (resetLimit) {
          el.fontGrid.innerHTML = "";
          if (!hasFiltersActive) appendUploaderCard();
          apiCatalogState.items = data.items || [];
        } else {
          apiCatalogState.items = apiCatalogState.items.concat(data.items || []);
        }

        const startIdx = resetLimit ? 0 : (apiCatalogState.items.length - (data.items || []).length);
        let countEl = document.getElementById("search-result-count");
        if (!countEl) {
          countEl = document.createElement("p");
          countEl.id = "search-result-count";
          countEl.className = "search-result-count";
          el.fontGrid.parentElement.insertBefore(countEl, el.fontGrid);
        }
        if (hasFiltersActive) {
          countEl.textContent = `Showing ${apiCatalogState.items.length} of ${apiCatalogState.total} matching fonts (Total: ${apiCatalogState.catalogTotal})`;
          countEl.classList.add("visible");
        } else {
          countEl.classList.remove("visible");
        }

        if (apiCatalogState.items.length === 0) {
          renderEmptyGridState();
          updateLoadMoreBtn(0, 0);
          updateResultsCounter();
          return;
        }

        (data.items || []).forEach((font, i) => appendFontCard(font, startIdx + i, startIdx + i + 1));
        updateLoadMoreBtn(apiCatalogState.total, apiCatalogState.items.length);
        updateResultsCounter();
        return;
      } else {
        apiCatalogState.loading = false;
        apiCatalogState.available = false;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      apiCatalogState.loading = false;
      apiCatalogState.available = false;
    }
  }

  // Fallback local filtering when /api/fonts is unavailable or Favorites vault active
  el.fontGrid.innerHTML = "";
  const filtered = getFilteredFonts();

  let countEl = document.getElementById("search-result-count");
  if (!countEl) {
    countEl = document.createElement("p");
    countEl.id = "search-result-count";
    countEl.className = "search-result-count";
    el.fontGrid.parentElement.insertBefore(countEl, el.fontGrid);
  }
  if (hasFiltersActive) {
    countEl.textContent = `Showing ${Math.min(currentRenderLimit, filtered.length)} of ${filtered.length} matching fonts (Total: ${fontsData.length})`;
    countEl.classList.add("visible");
  } else {
    countEl.classList.remove("visible");
  }

  if (!hasFiltersActive) {
    appendUploaderCard();
  }

  if (filtered.length === 0) {
    renderEmptyGridState();
    updateLoadMoreBtn(0, 0);
    return;
  }

  const toRender = filtered.slice(0, currentRenderLimit);
  toRender.forEach((font, i) => appendFontCard(font, i, i + 1));
  updateLoadMoreBtn(filtered.length, currentRenderLimit);
  updateResultsCounter();
}

function renderEmptyGridState() {
  el.fontGrid.innerHTML = `
    <div class="empty-search-state" style="grid-column: 1 / -1; text-align:center; padding: 4.5rem 1.5rem; width: 100%; border: 1px dashed var(--border-grey); border-radius: 12px; background: var(--off-white); margin: 2rem 0;" role="status">
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color: var(--signal-red); margin: 0 auto 1rem auto; display: block; opacity: 0.85;">
        <circle cx="11" cy="11" r="8"></circle>
        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
      </svg>
      <h3 style="font-size: 1.4rem; font-family: var(--font-display); margin-bottom: 0.5rem; color: var(--near-black);">No typography matched your criteria</h3>
      <p style="color: #666; font-size: 0.95rem; max-width: 460px; margin: 0 auto 1.5rem auto; line-height: 1.5;">
        Try adjusting source, license, or style filters, or clear your active filters to browse all verified fonts.
      </p>
      <button class="btn btn-outline" style="padding: 0.65rem 1.4rem; font-size: 0.85rem; cursor: pointer;" onclick="clearAllFilters()">
        Clear All Active Filters
      </button>
    </div>`;
}

function updateLoadMoreBtn(totalFiltered, currentLimit) {
  let btn = document.getElementById("load-more-fonts-btn");
  if (totalFiltered <= currentLimit) {
    if (btn) btn.style.display = "none";
    return;
  }
  
  if (!btn) {
    btn = document.createElement("button");
    btn.id = "load-more-fonts-btn";
    btn.className = "btn btn-outline";
    btn.style.margin = "3rem auto";
    btn.style.display = "block";
    btn.addEventListener("click", () => {
      currentRenderLimit += 24;
      renderGrid(false);
      window.FontVaultSFX?.play("progress-step");
    });
    const layout = el.fontGrid.closest(".content-layout");
    if (layout && layout.parentElement) {
      layout.parentElement.appendChild(btn);
    } else {
      el.fontGrid.parentElement.appendChild(btn);
    }
  } else {
    btn.style.display = "block";
  }
  btn.textContent = `Load More Fonts (${currentLimit} of ${totalFiltered})`;
}

// ─────────────────────────────────────────────────
//  TRENDING STRIP
// ─────────────────────────────────────────────────
function renderTrending() {
  const strip = el.trendingStrip;
  if (!strip) return;
  strip.innerHTML = "";

  const trending = trendingFontIds
    .map(id => fontsData.find(f => f.id === id))
    .filter(Boolean);

  trending.forEach((font, i) => {
    const fam = font.previewAllowed === false ? "var(--font-display)" : getSafeFontFamily(font);
    const providerLabel = window.getFontSourceLabel ? window.getFontSourceLabel(font.primarySourceId || font.provider) : String(font.provider || '').toUpperCase();

    const card = document.createElement("div");
    card.className = "trending-card";
    card.innerHTML = `
      <div class="trending-rank">#${String(i+1).padStart(2,'0')}</div>
      <div class="trending-name" style="font-family:${fam},serif;">${font.name}</div>
      <div class="trending-meta">
        <span class="trending-style-tag">${font.style}</span>
        <span class="trending-provider-tag">${providerLabel}</span>
      </div>
    `;
    card.dataset.id = font.id; // Store ID for delegation
    strip.appendChild(card);
  });

  // Preload trending fonts once the marquee nears the viewport
  const trendingObserver = new IntersectionObserver((entries, observer) => {
    if (entries.some(e => e.isIntersecting)) {
      trending.forEach(loadExternalFont);
      observer.disconnect();
    }
  }, { root: null, rootMargin: '360px 0px', threshold: 0 });
  trendingObserver.observe(strip);

  // Duplicate the entire inner HTML to create a seamless infinite loop
  strip.innerHTML += strip.innerHTML;

  // Event delegation for clicks
  strip.addEventListener("click", e => {
    const card = e.target.closest(".trending-card");
    if (card && card.dataset.id) {
      const font = fontsData.find(f => f.id === card.dataset.id);
      if (font) openDetailPanel(font);
    }
  });

  // Drag-to-scroll
  let isDown = false, startX, scrollLeft;
  strip.addEventListener("mousedown", e => { isDown = true; strip.classList.add("grabbing"); startX = e.pageX - strip.offsetLeft; scrollLeft = strip.scrollLeft; });
  strip.addEventListener("mouseleave", () => { isDown = false; strip.classList.remove("grabbing"); });
  strip.addEventListener("mouseup", () => { isDown = false; strip.classList.remove("grabbing"); });
  strip.addEventListener("mousemove", e => { if (!isDown) return; e.preventDefault(); const x = e.pageX - strip.offsetLeft; strip.scrollLeft = scrollLeft - (x - startX) * 1.5; });
}




function toggleCompare(fontId) {
  if (compareSet.has(fontId)) {
    compareSet.delete(fontId);
    window.FontVaultSFX?.play("deselect");
  } else {
    if (compareSet.size >= 3) {
      const firstId = [...compareSet][0];
      compareSet.delete(firstId);
    }
    compareSet.add(fontId);
    window.FontVaultSFX?.play("select");
  }
  updateCompareTray();
  // Refresh compare buttons on all visible cards
  document.querySelectorAll(".compare-add-btn").forEach(btn => {
    const id = btn.dataset.id;
    const inSet = compareSet.has(id);
    btn.classList.toggle("in-compare", inSet);
    if (btn.classList.contains("grid-stack-btn")) {
      btn.textContent = inSet ? "— STACK" : "+ STACK";
      btn.title = inSet ? "Remove from stack" : "Add to stack";
    } else {
      btn.textContent = inSet ? "✕ COMPARE" : "+ COMPARE";
      btn.title = inSet ? "Remove from compare" : "Add to compare";
    }
  });
}

function updateCompareTray() {
  const tray = el.compareTray;
  const fontsEl = el.compareTrayFonts;
  if (!tray || !fontsEl) return;

  if (compareSet.size === 0) {
    tray.classList.remove("visible");
    return;
  }

  tray.classList.add("visible");
  fontsEl.innerHTML = "";
  [...compareSet].forEach(id => {
    const font = findFontById(id);
    if (!font) return;
    const chip = document.createElement("div");
    chip.className = "compare-chip";
    chip.innerHTML = `<span>${font.name}</span><span class="compare-chip-remove" data-id="${id}">✕</span>`;
    chip.querySelector(".compare-chip-remove").addEventListener("click", e => {
      e.stopPropagation();
      toggleCompare(id);
    });
    fontsEl.appendChild(chip);
  });
}

function openComparison() {
  if (compareSet.size < 2) {
    window.FontVaultSFX?.play("blocked");
    alert("Select at least 2 fonts to compare. Use the + button on any card.");
    return;
  }
  renderCompareOverlay();
  el.compareOverlay.classList.add("visible");
  document.body.style.overflow = "hidden";
  window.FontVaultSFX?.play("open");
}

function closeComparison() {
  el.compareOverlay.classList.remove("visible");
  document.body.style.overflow = "";
  window.FontVaultSFX?.play("close");
}

function renderCompareOverlay() {
  const body = el.compareOverlayBody;
  body.innerHTML = "";
  const sharedText = el.compareSharedInput ? el.compareSharedInput.value || "The quick brown fox" : "The quick brown fox";

  [...compareSet].forEach(id => {
    const font = findFontById(id);
    if (!font) return;
    loadExternalFont(font);
    const fam = font.previewAllowed === false ? "var(--font-display)" : getSafeFontFamily(font);
    const providerLabel = window.getFontSourceLabel ? window.getFontSourceLabel(font.primarySourceId || font.provider) : String(font.provider || '').toUpperCase();

    const col = document.createElement("div");
    col.className = "compare-col";
    col.innerHTML = `
      <div class="compare-col-source">${providerLabel}</div>
      <div class="compare-col-name">${font.name}</div>
      <div class="compare-col-style">${font.style} · ${font.mood} · ${font.useCase}</div>
      <div class="compare-specimen" style="font-family:${fam},serif;" data-col-specimen>${sharedText}</div>
      <hr class="compare-col-divider">
      <div class="compare-col-meta">
        <div class="compare-meta-item"><label>Designer</label><span>${font.designer}</span></div>
        <div class="compare-meta-item"><label>Foundry</label><span>${font.foundry}</span></div>
        <div class="compare-meta-item"><label>Year</label><span>${font.year}</span></div>
        <div class="compare-meta-item"><label>Styles</label><span>${font.stylesCount}</span></div>
        <div class="compare-meta-item"><label>Availability</label><span>${font.availability}</span></div>
        <div class="compare-meta-item"><label>File Size</label><span>${font.fileSize}</span></div>
      </div>
      <div class="compare-col-download">
        <a href="${font.downloadUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-black" style="display:inline-block;padding:0.6rem 1.2rem;font-size:0.75rem;font-family:var(--font-mono);text-transform:uppercase;letter-spacing:0.06em;">Download ↗</a>
      </div>
    `;
    body.appendChild(col);
  });

  // Sync shared input to all specimen columns
  if (el.compareSharedInput) {
    el.compareSharedInput.addEventListener("input", e => {
      const val = e.target.value || "The quick brown fox";
      body.querySelectorAll("[data-col-specimen]").forEach(sp => sp.textContent = val);
    });
  }
}

// ─────────────────────────────────────────────────
//  DETAIL PANEL REDIRECT
// ─────────────────────────────────────────────────
function openDetailPanel(font) {
  if (typeof window.navigateToFontDetails === "function") {
    window.navigateToFontDetails(font);
  } else {
    window.location.href = `/fonts/${encodeURIComponent(font.id)}`;
  }
}




// ─────────────────────────────────────────────────
//  COLLECTION CARDS
// ─────────────────────────────────────────────────
function setupCollectionCards() {
  document.querySelectorAll(".collection-card[data-filter]").forEach(card => {
    card.addEventListener("click", () => {
      const [group, value] = card.dataset.filter.split(":");
      activeFilters[group] = value;
      setupFilters();
      renderGrid();
      document.getElementById("main-content").scrollIntoView({ behavior: "smooth" });
    });
  });
}

// ─────────────────────────────────────────────────
//  EVENT LISTENERS
// ─────────────────────────────────────────────────
function setupEventListeners() {
  // ── HERO & MOBILE SEARCH INTEGRATION (v15.0 SMOOTH DELAY ANIMATION) ─
  const heroSearchInput = document.getElementById("hero-search-input");
  const heroSearchForm = document.getElementById("hero-search-form");
  const heroSearchBtn = document.getElementById("hero-search-btn");
  const mobileSearchInput = document.getElementById("mobile-search-input");

  function scrollToFontResultsWithDelay() {
    if (heroSearchBtn) {
      heroSearchBtn.classList.add("is-searching");
    }
    // Smooth delay animation (240ms)
    setTimeout(() => {
      const fontTarget = document.getElementById("font-library-section") || el.fontGrid || document.getElementById("main-content");
      if (fontTarget) {
        const navHeight = 72;
        const targetTop = fontTarget.getBoundingClientRect().top + window.pageYOffset - navHeight;
        window.scrollTo({
          top: Math.max(0, targetTop),
          behavior: "smooth"
        });
      }
      if (heroSearchBtn) {
        setTimeout(() => heroSearchBtn.classList.remove("is-searching"), 400);
      }
    }, 240);
  }

  function performSearchQuery(query, autoScroll) {
    const cleanQuery = (query || "").trim();
    window.searchQuery = cleanQuery;
    if (el.searchInput) {
      el.searchInput.value = cleanQuery;
    }
    renderGrid(true);
    updateActiveFilterTags();
    updateCategoryCounts();

    if (autoScroll) {
      scrollToFontResultsWithDelay();
    }
  }

  if (heroSearchInput) {
    heroSearchInput.addEventListener("input", (e) => {
      performSearchQuery(e.target.value, false);
    });

    heroSearchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        if (e.defaultPrevented) return;
        e.preventDefault();
        performSearchQuery(heroSearchInput.value, true);
      }
    });
  }

  if (heroSearchForm) {
    heroSearchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = heroSearchInput ? heroSearchInput.value : "";
      performSearchQuery(val, true);
    });
  }

  if (mobileSearchInput) {
    mobileSearchInput.addEventListener("input", (e) => {
      performSearchQuery(e.target.value, false);
    });
    mobileSearchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        performSearchQuery(mobileSearchInput.value, true);
      }
    });
  }

  // ── MEGA MENU INTERACTIVE CATEGORY FILTERING (CLICK) ────────────────
  const megaDropdown = document.getElementById("categories-dropdown");

  function applyMegaCategorySelection(cat, shouldScroll = false) {
    const normCat = (cat === "all" || !cat) ? null : cat;
    activeFilters["Style"] = normCat;
    activeFilters["Favorites"] = false;
    window.searchQuery = "";
    if (heroSearchInput) heroSearchInput.value = "";
    if (el.searchInput) el.searchInput.value = "";

    setupFilters();
    renderGrid(true);
    renderActiveTags();
    updateClearButtonVisibility();

    // Visual active state on mega menu cards
    document.querySelectorAll(".mega-category-card").forEach(c => {
      const isThis = normCat ? (c.dataset.category && c.dataset.category.toLowerCase() === normCat.toLowerCase()) : (c.dataset.category === "all");
      c.classList.toggle("active", Boolean(isThis));
    });

    if (shouldScroll) {
      if (megaDropdown) {
        megaDropdown.classList.add("is-closed");
        megaDropdown.classList.remove("is-open");
      }
      setTimeout(() => {
        const fontTarget = document.getElementById("font-library-section") || el.fontGrid || document.getElementById("main-content");
        if (fontTarget) {
          const navHeight = 72;
          const targetTop = fontTarget.getBoundingClientRect().top + window.pageYOffset - navHeight;
          window.scrollTo({
            top: Math.max(0, targetTop),
            behavior: "smooth"
          });
        }
      }, 100);
    }
  }

  if (megaDropdown) {
    megaDropdown.addEventListener("mouseleave", () => {
      megaDropdown.classList.remove("is-closed");
    });
  }

  document.querySelectorAll(".mega-category-card").forEach(card => {
    // Filter and smooth scroll to results on click
    card.addEventListener("click", (e) => {
      e.preventDefault();
      const cat = card.dataset.category;
      applyMegaCategorySelection(cat, true);
      window.FontVaultSFX?.play(cat === "all" ? "deselect" : "select");
    });
  });

  // Curated Moods Filtering (Click)
  function applyMegaMoodSelection(mood, shouldScroll = false) {
    if (mood) {
      activeFilters["Mood"] = new Set([mood]);
      activeFilters["Style"] = null;
      activeFilters["Favorites"] = false;
      window.searchQuery = "";
      if (heroSearchInput) heroSearchInput.value = "";
      if (el.searchInput) el.searchInput.value = "";

      setupFilters();
      renderGrid(true);
      renderActiveTags();
      updateClearButtonVisibility();

      document.querySelectorAll(".mega-mood-tag").forEach(t => {
        t.classList.toggle("active", t.dataset.mood === mood);
      });

      if (shouldScroll) {
        if (megaDropdown) {
          megaDropdown.classList.add("is-closed");
          megaDropdown.classList.remove("is-open");
        }
        setTimeout(() => {
          const fontTarget = document.getElementById("font-library-section") || el.fontGrid || document.getElementById("main-content");
          if (fontTarget) {
            const navHeight = 72;
            const targetTop = fontTarget.getBoundingClientRect().top + window.pageYOffset - navHeight;
            window.scrollTo({
              top: Math.max(0, targetTop),
              behavior: "smooth"
            });
          }
        }, 100);
      }
    }
  }

  document.querySelectorAll(".mega-mood-tag").forEach(tag => {
    tag.addEventListener("click", (e) => {
      e.preventDefault();
      applyMegaMoodSelection(tag.dataset.mood, true);
      window.FontVaultSFX?.play("select");
    });
  });

  // Favourites buttons -> open vault / saved fonts
  const favBtns = [document.getElementById("vault-btn"), document.getElementById("mobile-favourites-btn")];
  favBtns.forEach(btn => {
    if (btn) {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        if (typeof openAuthModal === "function") {
          openAuthModal();
        }
      });
    }
  });

  // ── Newsletter Modal Handlers (Substack Embed Popup) ──
  const newsletterOverlay = document.getElementById("newsletter-modal-overlay");
  const newsletterCloseBtn = document.getElementById("newsletter-modal-close");

  window.openNewsletterModal = function() {
    if (!newsletterOverlay) return;
    const modalIframe = newsletterOverlay.querySelector('iframe[data-src]');
    if (modalIframe && !modalIframe.getAttribute('src')) {
      modalIframe.setAttribute('src', modalIframe.dataset.src);
    }
    newsletterOverlay.classList.add("visible");
    newsletterOverlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    window.FontVaultSFX?.play("open");
  };

  window.closeNewsletterModal = function() {
    if (!newsletterOverlay) return;
    newsletterOverlay.classList.remove("visible");
    newsletterOverlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    window.FontVaultSFX?.play("close");
  };

  if (newsletterCloseBtn) {
    newsletterCloseBtn.addEventListener("click", (e) => {
      e.preventDefault();
      window.closeNewsletterModal();
    });
  }

  if (newsletterOverlay) {
    newsletterOverlay.addEventListener("click", (e) => {
      if (e.target === newsletterOverlay) {
        window.closeNewsletterModal();
      }
    });
  }

  // Open modal when clicking Newsletter in navbar, mobile menu, or any newsletter link
  const navNewsletterBtn = document.getElementById("nav-newsletter-btn");
  const mobileNewsletterBtn = document.getElementById("mobile-newsletter-btn");
  [navNewsletterBtn, mobileNewsletterBtn].forEach(btn => {
    if (btn) {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        const mobileMenu = document.getElementById("mobile-menu");
        const hamburger = document.getElementById("hamburger-btn");
        if (mobileMenu && mobileMenu.classList.contains("is-open")) {
          mobileMenu.classList.remove("is-open");
          if (hamburger) hamburger.setAttribute("aria-expanded", "false");
        }
        window.openNewsletterModal();
      });
    }
  });

  document.querySelectorAll('a[href="#newsletter-modal"], a[href="#newsletter-section"].open-modal').forEach(a => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      window.openNewsletterModal();
    });
  });

  const vaultBtn = document.getElementById("vault-btn");
  if (vaultBtn) {
    vaultBtn.addEventListener("click", () => {
      activeFilters["Favorites"] = !activeFilters["Favorites"];
      vaultBtn.classList.toggle("active", activeFilters["Favorites"]);
      
      if (activeFilters["Favorites"]) {
        const favCount = window.favoritesSet ? window.favoritesSet.size : 0;
        if (window.showToast) {
          window.showToast(`My Vault: Showing ${favCount} saved favorite ${favCount === 1 ? 'font' : 'fonts'}. Click hearts on cards to add more.`, "info");
        }
        // Smooth scroll to the font grid
        if (el.fontGrid) {
          setTimeout(() => {
            el.fontGrid.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 100);
        }
      } else {
        if (window.showToast) {
          window.showToast("Exited My Vault. Showing full font library.", "info");
        }
      }
      renderGrid(true);
    });
  }

  // Global Text Preview
  const globalPreviewInput = document.getElementById("global-preview-input");
  const globalPreviewClear = document.getElementById("global-preview-clear");
  
  globalPreviewInput?.addEventListener("input", e => {
    globalPreviewText = e.target.value;
    
    if (globalPreviewClear) {
      if (globalPreviewText) globalPreviewClear.classList.add("visible");
      else globalPreviewClear.classList.remove("visible");
    }

    // Don't re-render the whole grid on every keystroke, just update the text in DOM
    document.querySelectorAll(".huge-preview-text").forEach(el => {
      if (globalPreviewText) {
        // Custom text: make editable so user can click & type
        el.contentEditable = "true";
        el.textContent = globalPreviewText;
      } else {
        // No custom text: restore font name, make non-editable so CSS ellipsis kicks in
        const fontName = el.dataset.fontName;
        el.textContent = fontName || el.textContent;
        el.contentEditable = "false";
      }
    });
  });

  globalPreviewClear?.addEventListener("click", () => {
    if (globalPreviewInput) {
      globalPreviewInput.value = "";
      globalPreviewInput.dispatchEvent(new Event("input")); // trigger the input logic to clear UI
      globalPreviewInput.focus();
    }
  });

  // Font Size Slider & Number Input
  const fontSizeSlider = document.getElementById("font-size-slider");
  const globalSizeInput = document.getElementById("global-size-input");
  const globalSizeReset = document.getElementById("global-size-reset");

  function syncGlobalSize(size) {
    if (fontSizeSlider) fontSizeSlider.value = size;
    if (globalSizeInput) globalSizeInput.value = size;
    
    // Toggle reset button (default is 120)
    if (globalSizeReset) {
      globalSizeReset.style.display = (parseInt(size) === 120) ? "none" : "inline";
    }

    if (el.fontGrid) {
      el.fontGrid.style.setProperty("--preview-font-size", `${size}px`);
      
      // Sync all card-specific sliders, inputs, and hide card resets
      const cardSliders = el.fontGrid.querySelectorAll(".card-size-slider");
      cardSliders.forEach(slider => {
        slider.value = size;
        const parentWrap = slider.closest(".card-size-slider-wrap");
        if (parentWrap) {
          const cardInput = parentWrap.querySelector(".card-size-input");
          if (cardInput) cardInput.value = size;
          const cardReset = parentWrap.querySelector(".card-size-reset");
          if (cardReset) cardReset.style.display = "none";
        }
      });
      // Remove individual font-size overrides on preview texts so global --preview-font-size drives them
      const previews = el.fontGrid.querySelectorAll(".huge-preview-text");
      previews.forEach(p => {
        p.style.fontSize = "";
        p.style.removeProperty("--preview-font-size");
      });
    }
  }

  const globalWeightSelect = document.getElementById("global-weight-select");
  if (globalWeightSelect) {
    globalWeightSelect.addEventListener("change", e => {
      const val = e.target.value === "default" ? "400" : e.target.value;
      if (el.fontGrid) {
        el.fontGrid.style.setProperty("--preview-font-weight", val);
        el.fontGrid.querySelectorAll(".huge-preview-text").forEach(p => {
          p.style.fontWeight = val;
        });
      }
      window.FontVaultSFX?.play("click");
    });
  }

  if (fontSizeSlider) {
    fontSizeSlider.addEventListener("input", e => syncGlobalSize(e.target.value));
  }
  if (globalSizeInput) {
    globalSizeInput.addEventListener("input", e => {
      let val = parseInt(e.target.value);
      if (isNaN(val)) return;
      
      // Update preview and slider with clamped value, but DO NOT overwrite input value itself yet
      let clampedVal = Math.min(220, Math.max(40, val));
      if (fontSizeSlider) fontSizeSlider.value = clampedVal;
      
      if (el.fontGrid) {
        el.fontGrid.style.setProperty("--preview-font-size", `${clampedVal}px`);
        
        // Sync all card-specific sliders and inputs (safe since global input is focused, not card inputs)
        const cardSliders = el.fontGrid.querySelectorAll(".card-size-slider");
        cardSliders.forEach(slider => {
          slider.value = clampedVal;
          const parentWrap = slider.closest(".card-size-slider-wrap");
          if (parentWrap) {
            const cardInput = parentWrap.querySelector(".card-size-input");
            if (cardInput) cardInput.value = clampedVal;
          }
        });
        
        // Remove individual font-size overrides on preview texts so global --preview-font-size drives them
        const previews = el.fontGrid.querySelectorAll(".huge-preview-text");
        previews.forEach(p => {
          p.style.fontSize = "";
          p.style.removeProperty("--preview-font-size");
        });
      }
      
      if (globalSizeReset) {
        globalSizeReset.style.display = (clampedVal === 120) ? "none" : "inline";
      }
    });

    // Clamp and fully sync when user finished typing or leaves the field
    globalSizeInput.addEventListener("change", e => {
      let val = parseInt(e.target.value);
      if (isNaN(val)) {
        syncGlobalSize(120);
      } else {
        let clamped = Math.min(220, Math.max(40, val));
        syncGlobalSize(clamped);
      }
    });
    globalSizeInput.addEventListener("blur", e => {
      let val = parseInt(e.target.value);
      if (isNaN(val)) {
        syncGlobalSize(120);
      } else {
        let clamped = Math.min(220, Math.max(40, val));
        syncGlobalSize(clamped);
      }
    });
  }

  if (globalSizeReset) {
    globalSizeReset.addEventListener("click", () => {
      syncGlobalSize(120);
    });
  }

  window.resetGlobalFontSize = function() {
    syncGlobalSize(120);
  };

  // Clear filters button bound once inside setupFilters() via data-bound guard


  el.browseBtn?.addEventListener("click", (e) => {
    e.preventDefault();
    document.getElementById("main-content").scrollIntoView({ behavior: "smooth" });
  });

  // Scroll arrow
  el.scrollArrow?.addEventListener("click", () =>
    document.getElementById("trending-section").scrollIntoView({ behavior: "smooth" })
  );

  // Submit a Font nav button → open auth modal
  const submitNavBtn = document.getElementById("submit-font-nav-btn");
  if (submitNavBtn) submitNavBtn.addEventListener("click", openAuthModal);

  // Submit a Font footer form → open auth modal
  const newsletterForm = document.getElementById("newsletter-form");
  if (newsletterForm) newsletterForm.addEventListener("submit", e => { e.preventDefault(); openAuthModal(); });



  // Dark mode toggle (guard against double-binding with shared.js)
  if (el.darkToggle && !el.darkToggle.dataset.fvBound) {
    el.darkToggle.dataset.fvBound = "1";
    el.darkToggle.addEventListener("click", toggleDarkMode);
  }

  // Keyboard: Escape closes all modals/panels
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      const newsletterOverlay = document.getElementById("newsletter-modal-overlay");
      const authOverlay = document.getElementById("auth-overlay");
      if (newsletterOverlay?.classList.contains("visible")) {
        window.closeNewsletterModal();
      } else if (authOverlay?.classList.contains("visible")) {
        authOverlay.classList.remove("visible");
        document.body.style.overflow = "";
      }
      else if (el.compareOverlay.classList.contains("visible")) closeComparison();
    }
  });

  // Compare tray
  el.compareNowBtn?.addEventListener("click", openComparison);
  el.compareClearBtn?.addEventListener("click", () => {
    compareSet.clear();
    updateCompareTray();
    document.querySelectorAll(".compare-add-btn").forEach(btn => {
      btn.classList.remove("in-compare");
      btn.textContent = "+ COMPARE";
    });
    window.FontVaultSFX?.play("deselect");
  });

  // Compare overlay — close
  el.compareCloseBtn?.addEventListener("click", closeComparison);

  // Scroll — progress bar
  window.addEventListener("scroll", () => {
    updateScrollProgress();
  }, { passive: true });

  // Mobile Collapsible Filters
  const filterWrapper = document.getElementById("filter-wrapper");
  const filterHeader = filterWrapper?.querySelector(".sidebar-filters-header");
  if (filterWrapper && filterHeader) {
    filterHeader.addEventListener("click", (e) => {
      // Don't toggle expansion if clicking on "Clear all" button
      if (e.target.closest("#clear-filters-btn")) return;
      
      // Only toggle on mobile screens
      if (window.innerWidth <= 640) {
        filterWrapper.classList.toggle("expanded");
      }
    });
  }

  // Collection cards
  setupCollectionCards();
}

// removeCustomFont: only removes LOCAL preview fonts (those dragged & dropped this session).
// Admin-uploaded fonts (from Supabase) can only be deleted via the Admin Dashboard.
// This function never touches Supabase storage or database.
window.removeCustomFont = function(fontId) {
  // Safety: only allow removing session-preview fonts, never DB-backed ones
  const font = fontsData.find(f => f.id === fontId);
  if (!font || !font.id.startsWith('preview-')) {
    console.warn('[FontVault] removeCustomFont: refusing to remove non-preview font', fontId);
    return;
  }

  // Remove from in-memory array only (no Supabase calls)
  fontsData = fontsData.filter(f => f.id !== fontId);

  if (window.favoritesSet) {
    window.favoritesSet.delete(fontId);
    try {
      localStorage.setItem('fontvault-favorites', JSON.stringify(Array.from(window.favoritesSet)));
    } catch (e) {}
  }

  if (typeof renderGrid === 'function') {
    renderGrid(true);
  }
  window.FontVaultSFX?.play("delete");
};

// ─────────────────────────────────────────────────
//  DOWNLOAD COUNT HELPERS
// ─────────────────────────────────────────────────

// Format number: 1234 → "1.2k", 999 → "999"
window.formatDownloadCount = function(n) {
  if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (n >= 1000)    return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
  return String(n);
};

// Trigger real font file download via our /api/download proxy + increment DB counter
window.downloadFont = async function(fontId, url, fontName, format) {
  if (!url || url === '#') return;

  const fontObj = findFontById(fontId) || (typeof fontsData !== 'undefined' ? fontsData.find(f => f.id === fontId || f.name === fontName) : null);
  const provider = (fontObj && (fontObj.primarySourceId || fontObj.provider)) || (url.includes('google') ? 'google' : (url.includes('adobe') ? 'adobe' : (url.includes('fontshare') ? 'fontshare' : 'custom')));

  if (fontObj && fontObj.proxyAllowed === false) {
    window.open(fontObj.downloadUrl || url, '_blank', 'noopener,noreferrer');
    if (window.showToast) {
      window.showToast(`Opening official source for ${fontName} (${fontObj.license?.label || 'licensed font'})...`, "info", 3500);
    }
    return;
  }

  const isGoogleFont = provider === 'google' || provider === 'google-fonts' || url.includes('fonts.google.com');
  const isAdobeFont = provider === 'adobe' || provider === 'adobe-fonts' || url.includes('fonts.adobe.com');
  const isFontshare = provider === 'fontshare' || url.includes('fontshare.com');

  const ext = (isGoogleFont || isFontshare) ? 'zip'
            : format === 'truetype' ? 'ttf'
            : format === 'opentype' ? 'otf'
            : (format || 'woff2');
  const safeFilename = `${fontName.replace(/[^a-zA-Z0-9_\- ]/g, '').replace(/\s+/g, '_')}_fonts.${ext}`;

  if (window.FontVaultAnalytics) {
    window.FontVaultAnalytics.trackDownload(fontName, ext);
  }

  if (isAdobeFont) {
    window.open(url, '_blank', 'noopener,noreferrer');
    if (window.showToast) {
      window.showToast(`Opening Adobe Fonts page for ${fontName}...`, "info", 3500);
    }
    return;
  }

  // ── Animate button: downloading state ────────────────────────
  const btn  = document.getElementById(`dl-btn-${fontId}`);
  const countEl = document.getElementById(`dl-count-${fontId}`);
  if (btn) {
    btn.classList.add('downloading');
    if (countEl) countEl.textContent = '↓ FETCHING...';
    btn.style.pointerEvents = 'none';
  }

  if (window.showToast) {
    window.showToast(`Preparing download for ${fontName}...`, "info", 2000);
  }

  // If the url is a data URL (base64 local custom font), download directly
  if (url.startsWith('data:')) {
    const a = document.createElement('a');
    a.href = url;
    a.download = safeFilename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    if (btn) {
      btn.classList.remove('downloading');
      btn.classList.add('downloaded');
      btn.style.pointerEvents = '';
    }
    if (window.showToast) {
      window.showToast(`Downloaded ${fontName}! Happy designing.`, "success");
    }
    window.FontVaultSFX?.play("complete");
    return;
  }

  let loadingLoop = window.FontVaultSFX?.startLoop("loading");
  let outcomeCue = null;

  try {
    let proxyUrl;

    if (isGoogleFont || isAdobeFont || isFontshare) {
      // First try fetching full ZIP package by font family name
      proxyUrl = `/api/download?family=${encodeURIComponent(fontName)}&filename=${encodeURIComponent(safeFilename)}`;
    } else {
      // Direct font file URL (Supabase, gstatic, etc.)
      proxyUrl = `/api/download?url=${encodeURIComponent(url)}&filename=${encodeURIComponent(safeFilename)}`;
    }

    // ── Fetch blob through proxy ──────────────────────────────
    const resp = await fetch(proxyUrl);
    if (resp.ok) {
      const blob = await resp.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = safeFilename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);

      // ── Success state on button ───────────────────────────────
      if (btn) {
        btn.classList.remove('downloading');
        btn.classList.add('downloaded');
        btn.style.pointerEvents = '';
      }
      outcomeCue = "complete";
      if (window.showToast) {
        window.showToast(`Downloaded ${fontName} (${ext.toUpperCase()})!`, "success");
      }
    } else {
      // Fallback for proprietary cloud-activated fonts (Adobe CC / external foundries)
      if (isAdobeFont) {
        window.open(url, '_blank');
        if (btn) {
          btn.classList.remove('downloading');
          btn.style.pointerEvents = '';
          if (countEl) countEl.textContent = 'ACTIVATE';
        }
        outcomeCue = "info";
        if (window.showToast) {
          window.showToast(`Opening Adobe Fonts activation page for ${fontName}...`, "info", 4000);
        }
      } else if (isFontshare) {
        window.open(url, '_blank');
        if (btn) {
          btn.classList.remove('downloading');
          btn.style.pointerEvents = '';
          if (countEl) countEl.textContent = 'DOWNLOAD';
        }
        outcomeCue = "info";
        if (window.showToast) {
          window.showToast(`Opening Fontshare download page for ${fontName}...`, "info", 4000);
        }
      } else {
        throw new Error(`Proxy returned ${resp.status}`);
      }
    }

  } catch (err) {
    console.warn('[FontVault] Download failed:', err);
    if (btn) {
      btn.classList.remove('downloading');
      btn.style.pointerEvents = '';
      if (countEl) countEl.textContent = 'RETRY';
    }
    outcomeCue = "error";
    if (window.showToast) {
      window.showToast(`Download failed for ${fontName}. Please try again.`, "error");
    }
  } finally {
    loadingLoop?.stop();
    loadingLoop = null;
    if (outcomeCue) window.FontVaultSFX?.play(outcomeCue);
  }

  // ── Increment counter in Supabase via RPC (non-blocking) ─────
  const sb = getSupabase();
  if (sb) {
    sb.rpc('increment_download_count', { font_id: fontId })
      .then(() => {
        const fontObj = fontsData.find(f => f.id === fontId);
        if (fontObj) {
          fontObj.downloadCount = (fontObj.downloadCount || 0) + 1;
          const el = document.getElementById(`dl-count-${fontId}`);
          if (el && !el.textContent.includes('RETRY')) {
            el.textContent = formatDownloadCount(fontObj.downloadCount);
          }
        }
      })
      .catch(() => {}); // silently ignore RPC errors for non-Supabase fonts
  }
};


function applyCardPreviewSize(previewText, size) {
  if (!previewText) return;
  if (size == null || size === "") {
    previewText.style.fontSize = "";
    previewText.style.removeProperty("--preview-font-size");
  } else {
    previewText.style.setProperty("--preview-font-size", `${size}px`);
  }
}

window.updateCardFontSize = function(slider, fontId) {
  const card = slider.closest(".font-card");
  if (card) {
    const size = slider.value;
    applyCardPreviewSize(card.querySelector(".huge-preview-text"), size);

    const sizeInput = card.querySelector(".card-size-input");
    if (sizeInput) sizeInput.value = size;

    const globalSize = parseInt(document.getElementById("font-size-slider")?.value || 120);
    const resetBtn = card.querySelector(".card-size-reset");
    if (resetBtn) {
      resetBtn.style.display = (parseInt(size) === globalSize) ? "none" : "inline";
    }
  }
};

window.updateCardFontSizeFromInput = function(input, fontId) {
  const card = input.closest(".font-card");
  if (card) {
    let size = parseInt(input.value);
    if (isNaN(size)) return;
    
    // Update preview and slider with clamped value, but DO NOT overwrite input.value yet
    let clampedVal = Math.min(200, Math.max(20, size));
    applyCardPreviewSize(card.querySelector(".huge-preview-text"), clampedVal);

    const slider = card.querySelector(".card-size-slider");
    if (slider) slider.value = clampedVal;

    const globalSize = parseInt(document.getElementById("font-size-slider")?.value || 120);
    const resetBtn = card.querySelector(".card-size-reset");
    if (resetBtn) {
      resetBtn.style.display = (clampedVal === globalSize) ? "none" : "inline";
    }
  }
};

window.finalizeCardFontSizeFromInput = function(input, fontId) {
  const card = input.closest(".font-card");
  if (card) {
    let size = parseInt(input.value);
    if (isNaN(size)) {
      resetCardFontSize(card.querySelector(".card-size-reset"), fontId);
      return;
    }
    let clampedVal = Math.min(200, Math.max(20, size));
    input.value = clampedVal;

    applyCardPreviewSize(card.querySelector(".huge-preview-text"), clampedVal);

    const slider = card.querySelector(".card-size-slider");
    if (slider) slider.value = clampedVal;
  }
};
window.resetCardFontSize = function(btn, fontId) {
  const card = btn.closest(".font-card");
  if (card) {
    const globalSize = parseInt(document.getElementById("font-size-slider")?.value || 120);
    
    const slider = card.querySelector(".card-size-slider");
    if (slider) slider.value = globalSize;

    const sizeInput = card.querySelector(".card-size-input");
    if (sizeInput) sizeInput.value = globalSize;

    applyCardPreviewSize(card.querySelector(".huge-preview-text"), null);

    btn.style.display = "none";
  }
};

// ─────────────────────────────────────────────────
//  INIT
// ─────────────────────────────────────────────────
async function init() {
  // Apply saved dark mode preference
  const savedDark = localStorage.getItem("fontvault-dark");
  if (savedDark === "1") {
    applyTheme(true);
  } else {
    applyTheme(false);
  }

  // Fonts data loaded from fonts.js

  // Parse search query from URL if coming from font detail page
  const params = new URLSearchParams(window.location.search);
  const q = params.get("search");
  if (q && el.searchInput) {
    el.searchInput.value = q;
    window.searchQuery = q;
  }
  if (params.get("login") === "true") {
    setTimeout(() => {
      if (typeof openAuthModal === "function") openAuthModal();
    }, 150);
  }
  if (params.get("vault") === "true") {
    activeFilters["Favorites"] = true;
    const vaultBtn = document.getElementById("vault-btn");
    if (vaultBtn) {
      vaultBtn.classList.add("active");
    }
  }

  setupFilters();
  if (el.fontGrid) {
    const initialSize = document.getElementById("font-size-slider")?.value || 120;
    el.fontGrid.style.setProperty("--preview-font-size", `${initialSize}px`);
  }
  renderGrid(true);
  renderTrending();
  setupEventListeners();

  // Load custom fonts from Supabase
  await loadCustomFontsFromSupabase();

  if ((params.get("scroll") === "true" || params.get("vault") === "true") && el.fontGrid) {
    // Small timeout to allow grid to render
    setTimeout(() => {
      el.fontGrid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  }
  setupSharedEventListeners();
  updateClearButtonVisibility();

  // Create global edit tooltip dynamically
  const tooltip = document.createElement("div");
  tooltip.id = "edit-tooltip";
  tooltip.className = "edit-tooltip";
  tooltip.textContent = "Click on text to edit";
  document.body.appendChild(tooltip);

  // Collection cards
  setupCollectionCards();
  
  // Initialize new trending section grid and mood filter
  setupTrendingNew();

  // Initialize display layout toggles (List/Grid)
  setupLayoutToggles();

  // Initialize FAQ accordion functionality
  setTimeout(setupFaqAccordion, 100);
}

// ─────────────────────────────────────────────────
//  NEW TRENDING SECTION BINDINGS & FILTERING
// ─────────────────────────────────────────────────
function setupTrendingNew() {
  const grid = document.querySelector(".trending-new-grid");
  if (grid) {
    // Preload fonts for trending cards as the section nears the viewport
    const newTrendingObserver = new IntersectionObserver((entries, observer) => {
      if (entries.some(e => e.isIntersecting)) {
        const seenIds = new Set();
        grid.querySelectorAll(".trending-new-card[data-id]").forEach(c => {
          const id = c.dataset.id;
          if (!id || seenIds.has(id)) return;
          seenIds.add(id);
          const fObj = fontsData.find(f => f.id === id);
          if (fObj) loadExternalFont(fObj);
        });
        observer.disconnect();
      }
    }, { root: null, rootMargin: '360px 0px', threshold: 0 });
    newTrendingObserver.observe(grid);

    // Duplicate innerHTML to create a seamless infinite marquee scroll loop
    grid.innerHTML += grid.innerHTML;

    // Delegated click listener on the marquee track ensures every card and cloned card responds
    grid.addEventListener("click", (e) => {
      const card = e.target.closest(".trending-new-card");
      if (!card) return;
      const fontId = card.dataset.id;
      if (!fontId) return;
      
      let font = fontsData.find(f => f.id === fontId);
      if (!font) {
        font = fontsData.find(f => f.name.toLowerCase() === fontId.replace(/-/g, ' '));
      }
      if (font) {
        openDetailPanel(font);
      } else if (typeof window.navigateToFontDetails === "function") {
        window.navigateToFontDetails(fontId);
      } else {
        window.location.href = `/fonts/${encodeURIComponent(fontId)}`;
      }
    });
  }

  const cards = document.querySelectorAll(".trending-new-card");
  const chips = document.querySelectorAll(".trending-mood-chip");

  // Keyboard navigation & accessibility for cards
  cards.forEach(card => {
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const fontId = card.dataset.id;
        if (fontId) {
          if (typeof window.navigateToFontDetails === "function") {
            window.navigateToFontDetails(fontId);
          } else {
            window.location.href = `/fonts/${encodeURIComponent(fontId)}`;
          }
        }
      }
    });
  });

  // Mood filter chip toggles & list filtering
  chips.forEach(chip => {
    chip.addEventListener("click", () => {
      chips.forEach(c => c.classList.remove("active"));
      chip.classList.add("active");

      const mood = chip.dataset.mood;
      if (!mood) return;
      window.FontVaultSFX?.play(mood === "all" ? "deselect" : "select");

      cards.forEach(card => {
        const tags = Array.from(card.querySelectorAll(".trending-new-tag"))
          .map(t => t.textContent.trim().toLowerCase());

        if (mood === "all" || tags.includes(mood)) {
          card.style.display = "flex";
        } else {
          card.style.display = "none";
        }
      });
    });
  });
}

// ─────────────────────────────────────────────────
//  DISPLAY LAYOUT VIEW TOGGLES (LIST / GRID)
// ─────────────────────────────────────────────────
function setupLayoutToggles() {
  const listBtn = document.getElementById("layout-list-btn");
  const gridBtn = document.getElementById("layout-grid-btn");
  const grid = document.getElementById("font-grid");

  if (!listBtn || !gridBtn || !grid) return;

  // Restore saved layout mode (defaulting to grid in v2)
  const savedLayout = localStorage.getItem("fontvault-layout") || "grid";
  if (savedLayout === "list") {
    grid.classList.remove("layout-grid-active");
    gridBtn.classList.remove("active");
    listBtn.classList.add("active");
  } else {
    grid.classList.add("layout-grid-active");
    listBtn.classList.remove("active");
    gridBtn.classList.add("active");
  }

  listBtn.addEventListener("click", () => {
    grid.classList.remove("layout-grid-active");
    gridBtn.classList.remove("active");
    listBtn.classList.add("active");
    localStorage.setItem("fontvault-layout", "list");
    window.FontVaultSFX?.play("select");
  });

  gridBtn.addEventListener("click", () => {
    grid.classList.add("layout-grid-active");
    listBtn.classList.remove("active");
    gridBtn.classList.add("active");
    localStorage.setItem("fontvault-layout", "grid");
    window.FontVaultSFX?.play("select");
  });
}

init();

// ─────────────────────────────────────────────────
//  HERO CURSOR GLOW — mouse-reactive spotlight
// ─────────────────────────────────────────────────
(function setupHeroCursorGlow() {
  const hero = document.getElementById("hero");
  const glow = document.getElementById("hero-cursor-glow");
  if (!hero || !glow) return;

  let raf;
  let targetX = 0, targetY = 0;
  let currentX = 0, currentY = 0;

  hero.addEventListener("mousemove", (e) => {
    const rect = hero.getBoundingClientRect();
    targetX = e.clientX - rect.left;
    targetY = e.clientY - rect.top;
  });

  hero.addEventListener("mouseleave", () => {
    glow.style.opacity = "0";
    cancelAnimationFrame(raf);
  });

  hero.addEventListener("mouseenter", () => {
    glow.style.opacity = "1";
    animate();
  });

  function animate() {
    // Smooth lerp
    currentX += (targetX - currentX) * 0.08;
    currentY += (targetY - currentY) * 0.08;
    glow.style.left = currentX + "px";
    glow.style.top  = currentY + "px";
    raf = requestAnimationFrame(animate);
  }
})();

// ─────────────────────────────────────────────────
//  FAQ ACCORDION INTERACTIVITY
// ─────────────────────────────────────────────────
function setupFaqAccordion() {
  const items = document.querySelectorAll(".faq-accordion-item");
  if (!items.length) return;

  items.forEach(item => {
    const trigger = item.querySelector(".faq-trigger");
    const content = item.querySelector(".faq-content");

    if (!trigger || !content) return;

    // Set initial aria state
    trigger.setAttribute("aria-expanded", item.classList.contains("active") ? "true" : "false");

    trigger.addEventListener("click", (e) => {
      e.preventDefault();
      const isActive = item.classList.contains("active");

      // Close all other accordion items
      items.forEach(otherItem => {
        if (otherItem !== item) {
          otherItem.classList.remove("active");
          const otherTrigger = otherItem.querySelector(".faq-trigger");
          const otherContent = otherItem.querySelector(".faq-content");
          if (otherTrigger) otherTrigger.setAttribute("aria-expanded", "false");
          if (otherContent) otherContent.style.maxHeight = "0px";
        }
      });

      // Toggle current item
      if (isActive) {
        item.classList.remove("active");
        trigger.setAttribute("aria-expanded", "false");
        content.style.maxHeight = "0px";
        window.FontVaultSFX?.play("collapse");
      } else {
        item.classList.add("active");
        trigger.setAttribute("aria-expanded", "true");
        window.FontVaultSFX?.play("expand");
        // Force reflow to get correct scrollHeight
        content.style.maxHeight = "none";
        const h = content.scrollHeight;
        content.style.maxHeight = "0px";
        // Trigger transition
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            content.style.maxHeight = (h > 0 ? h : 500) + "px";
          });
        });
      }
    });
  });
}

// Run after DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", setupFaqAccordion);
} else {
  // Small delay to ensure all layout is computed
  setTimeout(setupFaqAccordion, 50);
}


// ─────────────────────────────────────────────────────────────────
//  HERO CODE REVEAL — spotlight tracking + lerp + Lissajous touch
