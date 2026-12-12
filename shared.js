// shared.js

function getBadgeClass(a) {
  return ({Free:"badge-free","Free for Personal":"badge-personal",Trial:"badge-trial",Premium:"badge-premium",Paid:"badge-paid",Custom:"badge-custom"})[a] || "badge-free";
}

// ─────────────────────────────────────────────────
//  UNIVERSAL TOAST NOTIFICATION SYSTEM
// ─────────────────────────────────────────────────
window.showToast = function(message, type = "success", duration = 3500) {
  let container = document.getElementById("fv-toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "fv-toast-container";
    container.className = "fv-toast-container";
    container.setAttribute("role", "status");
    container.setAttribute("aria-live", "polite");
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = `fv-toast fv-toast-${type}`;
  
  let iconSvg = "";
  if (type === "success") {
    iconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>`;
  } else if (type === "error") {
    iconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`;
  } else {
    iconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
  }

  toast.innerHTML = `
    <div class="fv-toast-icon">${iconSvg}</div>
    <div class="fv-toast-msg">${message}</div>
    <button class="fv-toast-close" aria-label="Close notification">&times;</button>
  `;

  const closeBtn = toast.querySelector(".fv-toast-close");
  closeBtn.addEventListener("click", () => {
    toast.classList.add("fv-toast-hiding");
    setTimeout(() => toast.remove(), 250);
  });

  container.appendChild(toast);

  // Auto remove
  setTimeout(() => {
    if (toast.parentElement) {
      toast.classList.add("fv-toast-hiding");
      setTimeout(() => toast.remove(), 250);
    }
  }, duration);
};

// ─────────────────────────────────────────────────
//  FORM VALIDATION & SUPPORT HELPERS
// ─────────────────────────────────────────────────
window.handleFontSubmission = function(e, form) {
  if (e) e.preventDefault();
  const input = form ? form.querySelector("input") : document.querySelector(".newsletter-form input");
  if (!input) return false;
  
  const val = input.value.trim();
  if (!val) {
    window.FontVaultSFX?.play("error");
    window.showToast("Please enter a font name or foundry link to submit.", "error");
    input.focus();
    return false;
  }
  
  if (val.length < 2) {
    window.FontVaultSFX?.play("error");
    window.showToast("Please provide a valid font name or URL.", "error");
    input.focus();
    return false;
  }

  window.FontVaultSFX?.play("success");
  window.showToast("Thank you! Your font submission has been received for review.", "success");
  input.value = "";
  return false;
};

window.openContactSupport = function(e) {
  if (e) e.preventDefault();
  const email = "support@fontvault.com";
  const subject = encodeURIComponent("FontVault Support & Inquiries");
  const body = encodeURIComponent("Hi FontVault Team,\n\nI need assistance with: \n\n[Please describe your question or issue here]\n\nBest,\n");
  window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
};

// ─────────────────────────────────────────────────
//  SHARED: LOAD CUSTOM FONTS FROM SUPABASE
//  Called on both index.html and font.html (detail page)
//  so admin-uploaded fonts appear everywhere.
// ─────────────────────────────────────────────────
async function loadCustomFontsFromSupabase() {
  const url = window.SUPABASE_URL;
  const key = window.SUPABASE_ANON_KEY;

  if (!url || !key || url.includes("alvarlzjtdmkvbxehppt.supabase.co")) return;
  if (!window.supabase) return;

  try {
    const sb = window.supabase.createClient(url, key);
    const { data, error } = await sb.from('custom_fonts').select('*').order('created_at', { ascending: false });
    if (error) { console.warn('[FontVault] Supabase fetch error:', error.message); return; }
    if (!data || data.length === 0) return;

    data.forEach(row => {
      // Skip if already loaded (e.g. called twice)
      if (fontsData.find(f => f.id === row.id)) return;

      // Register @font-face so the font actually renders
      if (row.css_family && row.public_url) {
        const styleEl = document.createElement('style');
        styleEl.textContent = `@font-face { font-family: '${row.css_family}'; src: url('${row.public_url}') format('${row.format || 'woff2'}'); font-display: swap; }`;
        document.head.appendChild(styleEl);
      }

      fontsData.unshift({
        id: row.id,
        name: row.name,
        provider: 'custom',
        designer: row.designer || 'Unknown',
        foundry: row.foundry || '—',
        year: new Date(row.created_at).getFullYear().toString(),
        stylesCount: 1,
        languages: ['Latin'],
        description: row.description || `Uploaded font: ${row.name}`,
        availability: 'Custom',
        mood: row.tags?.[0] || 'Modern',
        useCase: 'Web',
        style: row.category || 'Sans-Serif',
        language: 'Latin',
        downloadUrl: row.public_url,
        price: row.is_free ? 'Free' : 'Paid',
        fileSize: row.file_size || '—',
        cssFamily: row.css_family ? `'${row.css_family}'` : `'${row.name}'`,
        format: row.format,
        slug: row.slug,
        pairsWith: []
      });
    });
  } catch (err) {
    console.warn('[FontVault] Failed to load custom fonts:', err);
  }
}

window.FONTVAULT_LIBRARIES = [
  { id: 'google-fonts', name: 'Google Fonts' },
  { id: 'fontshare', name: 'Fontshare' },
  { id: 'adobe-fonts', name: 'Adobe Fonts' },
  { id: 'velvetyne', name: 'Velvetyne' },
  { id: 'collletttivo', name: 'Collletttivo' },
  { id: 'league-of-moveable-type', name: 'The League of Moveable Type' },
  { id: 'uncut', name: 'UNCUT' },
  { id: 'open-foundry', name: 'Open Foundry' },
  { id: 'free-faces', name: 'Free Faces' },
  { id: 'font-squirrel', name: 'Font Squirrel' },
  { id: 'fonts-arena', name: 'Fonts Arena' },
  { id: 'fontsource', name: 'Fontsource' },
  { id: 'bunny-fonts', name: 'Bunny Fonts' },
  { id: 'use-and-modify', name: 'Use & Modify' },
  { id: 'omnibus-type', name: 'Omnibus-Type' },
  { id: 'indestructible-type', name: 'Indestructible Type' },
  { id: 'tunera', name: 'Tunera Type Foundry' },
  { id: 'font-library', name: 'Font Library' }
];

window.FONTVAULT_LICENSE_FILTERS = [
  { id: 'OFL-1.1', name: 'SIL OFL 1.1' },
  { id: 'ITF-FFL', name: 'ITF Free License' },
  { id: 'Apache-2.0', name: 'Apache 2.0' },
  { id: 'MIT', name: 'MIT License' },
  { id: 'Adobe-CC', name: 'Adobe Creative Cloud' },
  { id: 'Personal-Only', name: 'Personal Use Only' },
  { id: 'Unverified', name: 'Unverified' }
];

window.getFontSourceLabel = function(sourceId) {
  if (!sourceId) return 'INDEPENDENT';
  const legacyMap = {
    google: 'GOOGLE FONTS',
    fontshare: 'FONTSHARE',
    adobe: 'ADOBE FONTS',
    custom: 'LOCAL ASSET'
  };
  if (legacyMap[sourceId]) return legacyMap[sourceId];
  const found = window.FONTVAULT_LIBRARIES.find(l => l.id === sourceId);
  return found ? found.name.toUpperCase() : String(sourceId).replace(/-/g, ' ').toUpperCase();
};

function loadExternalFont(font) {
  if (!font) return;
  // Strictly skip unauthorized or unverified live font loading
  if (font.previewAllowed === false) return;

  const linkId = `font-face-${font.id || font.canonicalId}`;
  if (document.getElementById(linkId)) return;

  // 1. Unified multi-source preview descriptor
  const p = font.preview || (Array.isArray(font.sources) && font.sources.find(s => s.previewAllowed && s.preview)?.preview);
  if (p) {
    if ((p.mode === 'fontface-cdn' || p.mode === 'local-asset') && p.url) {
      const style = document.createElement("style");
      style.id = linkId;
      const fmt = p.format || (p.url.endsWith('.ttf') ? 'truetype' : p.url.endsWith('.otf') ? 'opentype' : 'woff2');
      style.textContent = `
        @font-face {
          font-family: '${p.fontFamily || font.name}';
          src: url('${p.url}') format('${fmt}');
          font-display: swap;
          font-weight: 100 900;
        }
      `;
      document.head.appendChild(style);
      return;
    }
    if (p.stylesheetUrl) {
      if (document.querySelector(`link[href="${p.stylesheetUrl}"]`)) return;
      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      link.href = p.stylesheetUrl;
      document.head.appendChild(link);
      return;
    }
  }

  // 2. Custom Local Bundled Fonts Support
  if (font.localUrl) {
    const style = document.createElement("style");
    style.id = linkId;
    let format = font.format || 'woff2';
    if (!font.format) {
      if (font.localUrl.endsWith('.ttf')) format = 'truetype';
      else if (font.localUrl.endsWith('.otf')) format = 'opentype';
      else if (font.localUrl.endsWith('.woff')) format = 'woff';
    }

    style.textContent = `
      @font-face {
        font-family: '${font.name}';
        src: url('${font.localUrl}') format('${format}');
        font-display: swap;
      }
    `;
    document.head.appendChild(style);
    return;
  }

  const link = document.createElement('link');
  link.id = linkId;
  link.rel = 'stylesheet';

  if (font.provider === "google" || font.primarySourceId === "google-fonts") {
    const n = font.name.replace(/\s+/g, '+');
    if (font.isVariable && Array.isArray(font.weights) && font.weights.length > 1) {
      const minW = font.weights[0];
      const maxW = font.weights[font.weights.length - 1];
      link.href = font.hasItalic
        ? `https://fonts.googleapis.com/css2?family=${n}:ital,wght@0,${minW}..${maxW};1,${minW}..${maxW}&display=swap`
        : `https://fonts.googleapis.com/css2?family=${n}:wght@${minW}..${maxW}&display=swap`;
    } else if (font.weights && Array.isArray(font.weights)) {
      const sorted = Array.from(new Set(font.weights)).sort((a, b) => a - b);
      link.href = `https://fonts.googleapis.com/css2?family=${n}:wght@${sorted.join(';')}&display=swap`;
    } else {
      link.href = `https://fonts.googleapis.com/css2?family=${n}:ital,wght@0,300;0,400;0,500;0,700;1,400&display=swap`;
    }
  } else if (font.provider === "fontshare" || font.primarySourceId === "fontshare") {
    const slug = font.slug || font.name.toLowerCase().replace(/\s+/g, '-');
    link.href = `https://api.fontshare.com/v2/css?f[]=${slug}@100,200,300,400,500,600,700,800,900&display=swap`;
  } else if (font.provider === "bunny-fonts" || font.primarySourceId === "bunny-fonts") {
    const slug = font.slug || font.name.toLowerCase().replace(/\s+/g, '-');
    link.href = `https://fonts.bunny.net/css?family=${encodeURIComponent(slug)}:400,700&display=swap`;
  } else if ((font.provider === "adobe" || font.primarySourceId === "adobe-fonts") && font.adobeCssUrl) {
    link.href = font.adobeCssUrl;
  }

  if (!link.href) {
    return;
  }
  if (document.querySelector(`link[href="${link.href}"]`)) {
    return;
  }
  document.head.appendChild(link);
}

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

function openAuthModal() {
  const overlay = document.getElementById("auth-overlay");
  if (overlay) {
    overlay.classList.add("visible");
    document.body.style.overflow = "hidden";
    window.FontVaultSFX?.play("open");
    setTimeout(() => {
      const emailField = document.getElementById("auth-email");
      if (emailField) emailField.focus();
    }, 350);
  }
}

function closeAuthModal() {
  const overlay = document.getElementById("auth-overlay");
  if (overlay) {
    overlay.classList.remove("visible");
    document.body.style.overflow = "";
    window.FontVaultSFX?.play("close");
  }
}

function renderUniversalNavbar() {
  const navbar = document.getElementById("navbar");
  if (!navbar) return;

  // If the navbar already has our logo image, do NOT overwrite it
  if (navbar.querySelector('.logo-img')) {
    return;
  }

  navbar.innerHTML = `
    <a href="/index.html" class="logo logo-link" aria-label="FontVault Homepage">
      <img src="data:image/png;base64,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" alt="FontVault" class="logo-img logo-img-light" style="height:32px;width:auto;display:block;">
      <img src="data:image/png;base64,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" alt="FontVault" class="logo-img logo-img-dark" style="height:32px;width:auto;display:none;">
    </a>
    <div class="nav-actions">
      <div class="search-container" id="search-container" role="search">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input type="text" id="search-input" placeholder="Search fonts, categories, designers..." autocomplete="off" aria-label="Search fonts by name, category, or designer" aria-autocomplete="list" aria-controls="search-dropdown">
        <svg id="search-clear-btn" class="search-clear-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" role="button" aria-label="Clear search">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
        
        <div class="search-dropdown" id="search-dropdown">
          <div class="search-dropdown-list" id="search-dropdown-list"></div>
          <div class="search-dropdown-footer" id="search-dropdown-footer">
            See all results for "<span id="search-dropdown-term"></span>" &rarr;
          </div>
        </div>
      </div>
      <a href="/index.html#newsletter-section" id="nav-newsletter-btn" class="nav-pill-btn nav-pill-newsletter" aria-label="Subscribe to Newsletter">Newsletter</a>
      <button id="vault-btn" class="nav-pill-btn nav-pill-login" aria-label="Login">Login</button>
      <button id="mobile-search-toggle-btn" class="nav-btn mobile-search-toggle-btn" aria-label="Search fonts" title="Search fonts">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
      </button>
      <button id="dark-toggle" class="nav-btn dark-toggle-btn" aria-label="Toggle dark mode" title="Toggle dark mode">
        <svg id="dark-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>
      <button id="hamburger-btn" class="hamburger-btn" aria-label="Open menu" aria-expanded="false">
        <span class="hamburger-line"></span>
        <span class="hamburger-line"></span>
        <span class="hamburger-line"></span>
      </button>
    </div>
    <div id="mobile-search-drawer" class="mobile-search-drawer" aria-hidden="true">
      <div class="mobile-search-drawer-inner">
        <svg class="mobile-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
        <input type="text" id="mobile-header-search-input" placeholder="Search fonts, styles, designers..." autocomplete="off" aria-label="Search fonts on mobile">
        <button type="button" id="mobile-search-clear-btn" class="mobile-search-clear" aria-label="Clear search text">&times;</button>
      </div>
    </div>
    <div id="mobile-menu" class="mobile-menu">
      <div class="mobile-search-wrap">
        <div class="mobile-search-input-row">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
          </svg>
          <input type="text" id="mobile-search-input" placeholder="Search fonts..." autocomplete="off" aria-label="Search fonts">
        </div>
      </div>
      <a href="/index.html" class="mobile-menu-item">Fonts</a>
      <a href="/font-pairing.html" class="mobile-menu-item">Pairings</a>
      <a href="/collections.html" class="mobile-menu-item">Collections</a>
      <a href="/blog.html" class="mobile-menu-item">Blog</a>
      <div class="mobile-menu-divider"></div>
      <button id="mobile-login-btn" class="mobile-menu-item accent-item">Login</button>
    </div>
  `;
  window.FontVaultSFX?.mountSoundToggle();
}

let sharedEventListenersSetup = false;
function setupSharedEventListeners() {
  if (sharedEventListenersSetup) return;
  sharedEventListenersSetup = true;

  const darkToggle = document.getElementById("dark-toggle");
  if (darkToggle && !darkToggle.dataset.fvBound) {
    darkToggle.dataset.fvBound = "1";
    darkToggle.addEventListener("click", toggleDarkMode);
  }

  // Logo home click
  const logos = document.querySelectorAll(".logo");
  logos.forEach(logo => {
    logo.addEventListener("click", (e) => {
      e.preventDefault();
      const isHomePage = window.location.pathname === '/' || 
                         window.location.pathname.endsWith('index.html') ||
                         window.location.pathname === '';
      if (!isHomePage) {
        window.location.href = '/index.html';
      } else {
        if (typeof clearAllFilters === "function") clearAllFilters();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  });

  const vaultBtn = document.getElementById("vault-btn");
  if (vaultBtn) {
    vaultBtn.addEventListener("click", () => {
      const isHome = window.location.pathname === '/' || window.location.pathname.endsWith('index.html') || window.location.pathname === '';
      if (!isHome) {
        if (document.getElementById("auth-overlay") && typeof openAuthModal === "function") {
          openAuthModal();
        } else {
          window.location.href = '/index.html?login=true';
        }
      }
    });
  }

  const submitNavBtn = document.getElementById("submit-font-nav-btn");
  if (submitNavBtn) {
    submitNavBtn.addEventListener("click", () => {
      if (typeof openAuthModal === "function") {
        openAuthModal();
      } else {
        window.location.href = '/index.html#submit';
      }
    });
  }

  // Bind Hero & Navbar live font auto-suggest
  bindSharedSearchAndSuggestions();

  // Auth modal handlers
  const authTabBtns = document.querySelectorAll(".auth-tab");
  const overlay = document.getElementById("auth-overlay");
  if (overlay) {
    overlay.addEventListener("click", e => {
      if (e.target === overlay) closeAuthModal();
    });
  }
  const closeAuthBtn = document.getElementById("auth-close") || document.getElementById("close-auth-btn");
  if (closeAuthBtn) {
    closeAuthBtn.addEventListener("click", closeAuthModal);
  }

  authTabBtns.forEach(btn => {
    btn.addEventListener("click", e => {
      authTabBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      const mode = btn.dataset.mode;
      const subtitle = document.getElementById("auth-subtitle");
      const submitBtn = document.getElementById("btn-auth-submit");
      const forgotLink = document.getElementById("auth-forgot");
      if (mode === "signup") {
        if (subtitle) subtitle.textContent = "Create an account to submit and save fonts.";
        if (submitBtn) submitBtn.textContent = "Create Account";
        if (forgotLink) forgotLink.style.display = "none";
      } else {
        if (subtitle) subtitle.textContent = "Sign in to submit and save fonts.";
        if (submitBtn) submitBtn.textContent = "Sign In";
        if (forgotLink) forgotLink.style.display = "";
      }
    });
  });

  const googleBtn = document.getElementById("btn-google-signin");
  if (googleBtn) {
    googleBtn.addEventListener("click", () => {
      googleBtn.textContent = "Redirecting to Google...";
      googleBtn.disabled = true;
      setTimeout(() => {
        closeAuthModal();
        googleBtn.innerHTML = `<svg width="18" height="18" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg"><path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/><path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z" fill="#34A853"/><path d="M3.964 10.707c-.18-.54-.282-1.117-.282-1.707s.102-1.167.282-1.707V4.961H.957C.347 6.175 0 7.55 0 9s.348 2.825.957 4.039l3.007-2.332z" fill="#FBBC05"/><path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.961L3.964 7.293C4.672 5.166 6.656 3.58 9 3.58z" fill="#EA4335"/></svg> Continue with Google`;
        googleBtn.disabled = false;
        alert("Google Sign-in is not connected to a backend in this demo. This is a UI prototype.");
      }, 1200);
    });
  }

  const form = document.getElementById("auth-form");
  if (form) {
    form.addEventListener("submit", e => {
      e.preventDefault();
      const email = document.getElementById("auth-email")?.value.trim();
      const password = document.getElementById("auth-password")?.value;
      const activeTab = document.querySelector(".auth-tab.active")?.dataset.mode;

      if (!email || !password) { alert("Please fill in both email and password."); return; }
      if (password.length < 6) { alert("Password must be at least 6 characters."); return; }

      const submitBtn = document.getElementById("btn-auth-submit");
      if (submitBtn) { submitBtn.textContent = "Please wait..."; submitBtn.disabled = true; }
      setTimeout(() => {
        closeAuthModal();
        if (submitBtn) { submitBtn.textContent = activeTab === "signup" ? "Create Account" : "Sign In"; submitBtn.disabled = false; }
        alert(`Welcome to FontVault!`);
      }, 1000);
    });
  }

  const submitFontBtn = document.getElementById("btn-submit-font");
  if (submitFontBtn) {
    submitFontBtn.addEventListener("click", () => {
      openAuthModal();
    });
  }

  // Mobile Search Drawer Logic
  const mobileSearchToggleBtn = document.getElementById("mobile-search-toggle-btn");
  const mobileSearchDrawer = document.getElementById("mobile-search-drawer");
  const mobileHeaderSearchInput = document.getElementById("mobile-header-search-input");
  const mobileSearchClearBtn = document.getElementById("mobile-search-clear-btn");

  if (mobileSearchToggleBtn && mobileSearchDrawer) {
    mobileSearchToggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = mobileSearchDrawer.classList.toggle("open");
      mobileSearchToggleBtn.classList.toggle("active", isOpen);
      mobileSearchDrawer.setAttribute("aria-hidden", !isOpen);
      window.FontVaultSFX?.play(isOpen ? "open" : "close");
      if (isOpen) {
        const mobileMenu = document.getElementById("mobile-menu");
        const hamburgerBtn = document.getElementById("hamburger-btn");
        if (mobileMenu && hamburgerBtn) {
          mobileMenu.classList.remove("open");
          hamburgerBtn.classList.remove("open");
          hamburgerBtn.setAttribute("aria-expanded", "false");
        }
        if (mobileHeaderSearchInput) {
          setTimeout(() => mobileHeaderSearchInput.focus(), 150);
        }
      }
    });

    document.addEventListener("click", (e) => {
      if (!mobileSearchDrawer.contains(e.target) && !mobileSearchToggleBtn.contains(e.target)) {
        mobileSearchDrawer.classList.remove("open");
        mobileSearchToggleBtn.classList.remove("active");
        mobileSearchDrawer.setAttribute("aria-hidden", "true");
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        mobileSearchDrawer.classList.remove("open");
        mobileSearchToggleBtn.classList.remove("active");
        mobileSearchDrawer.setAttribute("aria-hidden", "true");
      }
    });
  }

  if (mobileSearchClearBtn && mobileHeaderSearchInput) {
    mobileSearchClearBtn.addEventListener("click", () => {
      mobileHeaderSearchInput.value = "";
      const mainSearch = document.getElementById("search-input");
      if (mainSearch) {
        mainSearch.value = "";
        mainSearch.dispatchEvent(new Event("input", { bubbles: true }));
      }
      mobileHeaderSearchInput.focus();
    });
  }

  if (mobileHeaderSearchInput) {
    mobileHeaderSearchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const q = mobileHeaderSearchInput.value.trim();
        if (!q) return;
        const mainSearch = document.getElementById("search-input");
        if (mainSearch) {
          mainSearch.value = q;
          mainSearch.dispatchEvent(new Event("input", { bubbles: true }));
          mobileSearchDrawer?.classList.remove("open");
          mobileSearchToggleBtn?.classList.remove("active");
          mobileSearchDrawer?.setAttribute("aria-hidden", "true");
          const grid = document.getElementById("font-library-section") || document.getElementById("main-content");
          if (grid) grid.scrollIntoView({ behavior: "smooth" });
        } else {
          window.location.href = `index.html?search=${encodeURIComponent(q)}`;
        }
      }
    });

    mobileHeaderSearchInput.addEventListener("input", (e) => {
      const mainSearch = document.getElementById("search-input");
      if (mainSearch) {
        mainSearch.value = e.target.value;
        mainSearch.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });
  }

  // Mobile Hamburger Menu Logic
  const hamburgerBtn = document.getElementById("hamburger-btn");
  const mobileMenu = document.getElementById("mobile-menu");
  const mobileSubmitBtn = document.getElementById("mobile-submit-btn");
  const mobileLoginBtn = document.getElementById("mobile-login-btn");

  if (hamburgerBtn && mobileMenu) {
    hamburgerBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (mobileSearchDrawer) {
        mobileSearchDrawer.classList.remove("open");
        mobileSearchToggleBtn?.classList.remove("active");
        mobileSearchDrawer.setAttribute("aria-hidden", "true");
      }
      const isOpen = mobileMenu.classList.toggle("open");
      hamburgerBtn.classList.toggle("open");
      hamburgerBtn.setAttribute("aria-expanded", isOpen);
      window.FontVaultSFX?.play(isOpen ? "open" : "close");
    });

    // Close menu when clicking outside
    document.addEventListener("click", (e) => {
      if (!mobileMenu.contains(e.target) && !hamburgerBtn.contains(e.target)) {
        mobileMenu.classList.remove("open");
        hamburgerBtn.classList.remove("open");
        hamburgerBtn.setAttribute("aria-expanded", "false");
      }
    });
  }

  if (mobileSubmitBtn) {
    mobileSubmitBtn.addEventListener("click", () => {
      if (mobileMenu && hamburgerBtn) {
        mobileMenu.classList.remove("open");
        hamburgerBtn.classList.remove("open");
        hamburgerBtn.setAttribute("aria-expanded", "false");
      }
      openAuthModal();
    });
  }

  if (mobileLoginBtn) {
    mobileLoginBtn.addEventListener("click", () => {
      if (mobileMenu && hamburgerBtn) {
        mobileMenu.classList.remove("open");
        hamburgerBtn.classList.remove("open");
        hamburgerBtn.setAttribute("aria-expanded", "false");
      }
      // Explicitly switch to Sign In mode
      const signinTab = document.querySelector('.auth-tab[data-mode="signin"]');
      if (signinTab) {
        signinTab.click();
      }
      openAuthModal();
    });
  }

  // Mobile search input — redirect to homepage with query, or wire to main search
  const mobileSearchInput = document.getElementById("mobile-search-input");
  if (mobileSearchInput) {
    mobileSearchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const q = mobileSearchInput.value.trim();
        if (!q) return;
        // If main search input exists on this page, sync and trigger it
        const mainSearch = document.getElementById("search-input");
        if (mainSearch) {
          mainSearch.value = q;
          mainSearch.dispatchEvent(new Event("input", { bubbles: true }));
          // Close mobile menu
          if (mobileMenu && hamburgerBtn) {
            mobileMenu.classList.remove("open");
            hamburgerBtn.classList.remove("open");
            hamburgerBtn.setAttribute("aria-expanded", "false");
          }
        } else {
          // Navigate to home with search query
          window.location.href = `/index.html?search=${encodeURIComponent(q)}`;
        }
      }
    });
  }
}

function fvEscapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const _fvSuggestCache = new Map();
function getLocalFontSuggestions(query, limit = 6) {
  const q = (query || '').trim().toLowerCase();
  if (!q) return [];
  const fontList = typeof fontsData !== 'undefined' && Array.isArray(fontsData) ? fontsData : [];
  const prefixMatches = [];
  const otherMatches = [];
  const seen = new Set();

  for (const font of fontList) {
    if (!font || !font.id || seen.has(font.id)) continue;
    const nameL = (font.name || '').toLowerCase();
    const tagsStr = Array.isArray(font.tags) ? font.tags.join(' ') : (font.tags || '');
    const isHit = [font.name, font.designer, font.foundry, font.style, font.provider, font.primarySourceId, font.mood, font.useCase, tagsStr]
      .some(v => v && String(v).toLowerCase().includes(q));
    if (!isHit) continue;
    seen.add(font.id);
    if (nameL.startsWith(q)) {
      prefixMatches.push(font);
    } else {
      otherMatches.push(font);
    }
  }
  return [...prefixMatches, ...otherMatches].slice(0, limit);
}

async function fetchFontSuggestionsFromApi(query, limit = 6, signal) {
  const clean = (query || '').trim();
  if (!clean) return [];
  const key = `${clean.toLowerCase()}::${limit}`;
  if (_fvSuggestCache.has(key)) return _fvSuggestCache.get(key);

  const res = await fetch(`/api/fonts?q=${encodeURIComponent(clean)}&limit=${limit}&page=1`, { signal });
  if (!res.ok) return [];
  const data = await res.json();
  const list = Array.isArray(data.items) ? data.items : (Array.isArray(data.fonts) ? data.fonts : []);
  if (_fvSuggestCache.size >= 50) {
    const firstKey = _fvSuggestCache.keys().next().value;
    _fvSuggestCache.delete(firstKey);
  }
  _fvSuggestCache.set(key, list);
  return list;
}

function getOrCreateFontLoaderOverlay() {
  let overlay = document.getElementById('fv-font-loader-overlay');
  if (overlay) return overlay;

  overlay = document.createElement('div');
  overlay.id = 'fv-font-loader-overlay';
  overlay.className = 'fv-font-loader-overlay';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML = `
    <div class="fv-font-loader-progress"></div>
    <div class="fv-font-loader-stage">
      <span class="fv-font-loader-kicker">Loading Specimen</span>
      <div class="fv-font-loader-title" id="fv-loader-font-name">FontVault</div>
      <div class="fv-font-loader-meta" id="fv-loader-font-meta">Preparing glyphs, metrics &amp; variable axes</div>
    </div>
  `;
  document.body.appendChild(overlay);
  return overlay;
}

window.navigateToFontDetails = function(fontOrId, explicitDestUrl) {
  const isObj = fontOrId && typeof fontOrId === 'object';
  const fontId = isObj ? fontOrId.id : String(fontOrId || '').trim();
  if (!fontId) return;

  let fontMeta = isObj ? fontOrId : null;
  if (!fontMeta && typeof fontsData !== 'undefined' && Array.isArray(fontsData)) {
    fontMeta = fontsData.find(f => f.id === fontId) || null;
  }

  const destUrl = explicitDestUrl || `/fonts/${encodeURIComponent(fontId)}`;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.location.href = destUrl;
    return;
  }

  if (!document.querySelector(`link[rel="prefetch"][href="${destUrl}"]`)) {
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = destUrl;
    document.head.appendChild(link);
  }

  const overlay = getOrCreateFontLoaderOverlay();
  const titleEl = document.getElementById('fv-loader-font-name');
  const metaEl = document.getElementById('fv-loader-font-meta');

  if (fontMeta) {
    if (typeof loadExternalFont === 'function' && fontMeta.previewAllowed !== false) {
      loadExternalFont(fontMeta);
    }
    if (titleEl) {
      titleEl.textContent = fontMeta.name || fontId;
      titleEl.style.fontFamily = (fontMeta.previewAllowed !== false && fontMeta.cssFamily)
        ? `${fontMeta.cssFamily}, var(--fp-font-ui)`
        : 'var(--fp-font-ui)';
    }
    if (metaEl) {
      const src = window.getFontSourceLabel
        ? window.getFontSourceLabel(fontMeta.primarySourceId || fontMeta.provider)
        : (fontMeta.provider || 'Specimen');
      const creator = fontMeta.foundry || fontMeta.designer || src;
      metaEl.textContent = creator !== src ? `${creator} · ${src}` : `${src} · Opening specimen`;
    }
  } else {
    if (titleEl) {
      titleEl.textContent = fontId.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
      titleEl.style.fontFamily = 'var(--fp-font-ui)';
    }
    if (metaEl) metaEl.textContent = 'Preparing glyphs, metrics & variable axes';
  }

  window.FontVaultSFX?.play('select');
  overlay.setAttribute('aria-hidden', 'false');
  overlay.classList.remove('is-leaving');
  void overlay.offsetWidth;
  overlay.classList.add('is-active');

  setTimeout(() => {
    window.location.href = destUrl;
  }, 320);
};

// Shared Search Auto-Suggest Binder (Navbar Search & Hero Search)
function mountSearchAutoSuggest({ inputEl, containerEl, dropdownEl, listEl, footerEl, termEl, clearBtnEl, onFooterSubmit }) {
  if (!inputEl || !dropdownEl || !listEl) return;

  let activeIdx = -1;
  let debounceTimer = null;
  let activeAbort = null;
  let latestToken = 0;

  function saveRecentSearch(query) {
    if (!query) return;
    try {
      const saved = localStorage.getItem('fontvault-recent-searches');
      let searches = saved ? JSON.parse(saved) : [];
      searches = searches.filter(s => s.toLowerCase() !== query.toLowerCase());
      searches.unshift(query);
      if (searches.length > 5) searches.pop();
      localStorage.setItem('fontvault-recent-searches', JSON.stringify(searches));
    } catch (e) {
      console.error('Failed to save recent search:', e);
    }
  }

  function renderRecent() {
    try {
      const saved = localStorage.getItem('fontvault-recent-searches');
      const searches = saved ? JSON.parse(saved) : [];
      if (searches.length === 0) {
        dropdownEl.classList.remove('visible');
        return;
      }
      if (footerEl) footerEl.style.display = 'none';
      activeIdx = -1;

      listEl.innerHTML = `
        <div class="search-dropdown-section-hdr" style="padding: 0.5rem 1rem; font-size: 0.7rem; text-transform: uppercase; color: var(--fp-subtle, #888); font-family: var(--font-mono); font-weight: 700; border-bottom: 1px solid var(--fp-border-soft, var(--border-grey)); display: flex; justify-content: space-between; align-items: center;">
          <span>Recent Searches</span>
          <button type="button" class="clear-recent-searches-btn" style="background: none; border: none; color: var(--signal-red, #dc2626); font-size: 0.7rem; cursor: pointer; text-transform: uppercase; font-weight: 700;">Clear All</button>
        </div>
        ${searches.map(q => `
          <div class="search-dropdown-recent-item" data-query="${fvEscapeHtml(q)}" role="option" style="display: flex; align-items: center; justify-content: space-between;">
            <div style="display: flex; align-items: center; gap: 0.75rem; min-width: 0; flex: 1;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--fp-subtle, #888); flex-shrink: 0;">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
              </svg>
              <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${fvEscapeHtml(q)}</span>
            </div>
            <button type="button" class="delete-recent-search-btn" data-query="${fvEscapeHtml(q)}" aria-label="Remove search">&times;</button>
          </div>
        `).join('')}
      `;

      listEl.querySelectorAll('.search-dropdown-recent-item').forEach(item => {
        item.addEventListener('click', (e) => {
          if (e.target.closest('.delete-recent-search-btn')) return;
          const q = item.dataset.query;
          inputEl.value = q;
          dropdownEl.classList.remove('visible');
          if (clearBtnEl) clearBtnEl.classList.add('visible');
          inputEl.dispatchEvent(new Event('input', { bubbles: true }));
          if (typeof onFooterSubmit === 'function') onFooterSubmit(q);
        });
      });

      listEl.querySelectorAll('.delete-recent-search-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const targetQ = btn.dataset.query;
          try {
            const savedList = JSON.parse(localStorage.getItem('fontvault-recent-searches') || '[]');
            localStorage.setItem('fontvault-recent-searches', JSON.stringify(savedList.filter(s => s !== targetQ)));
          } catch {}
          renderRecent();
        });
      });

      const clearAllBtn = listEl.querySelector('.clear-recent-searches-btn');
      if (clearAllBtn) {
        clearAllBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          localStorage.removeItem('fontvault-recent-searches');
          dropdownEl.classList.remove('visible');
        });
      }
      dropdownEl.classList.add('visible');
    } catch (e) {
      console.error('Error rendering recent searches:', e);
    }
  }

  function paintMatches(query, matches, isLoadingMore) {
    if (footerEl) footerEl.style.display = matches.length > 0 ? '' : 'none';
    if (termEl) termEl.textContent = query;
    activeIdx = -1;

    if (matches.length === 0) {
      listEl.innerHTML = isLoadingMore
        ? `<div class="search-dropdown-item" style="cursor:default;color:var(--fp-subtle, #888);">Searching catalog for "${fvEscapeHtml(query)}"...</div>`
        : `<div class="search-dropdown-item" style="cursor:default;color:var(--fp-subtle, #888);">No fonts found matching "${fvEscapeHtml(query)}"</div>`;
      dropdownEl.classList.add('visible');
      return;
    }

    listEl.innerHTML = matches.map(font => {
      if (typeof loadExternalFont === 'function' && font.previewAllowed !== false) loadExternalFont(font);
      const fam = (font.previewAllowed !== false && font.cssFamily) ? font.cssFamily : 'var(--fp-font-ui)';
      const providerLabel = window.getFontSourceLabel
        ? window.getFontSourceLabel(font.primarySourceId || font.provider)
        : (font.provider || 'Font');
      const creator = font.designer || font.foundry || 'Independent';
      return `
        <div class="search-dropdown-item" data-id="${fvEscapeHtml(font.id)}" role="option">
          <div class="search-dropdown-item-left">
            <span class="search-dropdown-name" style="font-family:${fam}, var(--fp-font-ui), sans-serif;">${fvEscapeHtml(font.name)}</span>
            <span class="search-dropdown-meta">${fvEscapeHtml(font.style || 'Sans-Serif')} &middot; ${fvEscapeHtml(creator)}${font.isVariable ? ' &middot; Variable' : ''}</span>
          </div>
          <span class="search-dropdown-provider">${fvEscapeHtml(providerLabel)}</span>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('.search-dropdown-item[data-id]').forEach(item => {
      item.addEventListener('click', () => {
        const id = item.dataset.id;
        const font = matches.find(f => f.id === id)
          || (typeof fontsData !== 'undefined' ? fontsData.find(f => f.id === id) : null);
        const q = inputEl.value.trim();
        saveRecentSearch(q);
        if (window.FontVaultAnalytics) window.FontVaultAnalytics.trackSearch(q, matches.length);
        dropdownEl.classList.remove('visible');
        window.navigateToFontDetails(font || id);
      });
    });

    dropdownEl.classList.add('visible');
  }

  function updateSuggestions(query) {
    const clean = (query || '').trim();
    if (activeAbort) {
      activeAbort.abort();
      activeAbort = null;
    }
    clearTimeout(debounceTimer);

    if (!clean) {
      renderRecent();
      return;
    }

    const token = ++latestToken;
    const localMatches = getLocalFontSuggestions(clean, 6);
    paintMatches(clean, localMatches, localMatches.length === 0);

    debounceTimer = setTimeout(async () => {
      const ctrl = new AbortController();
      activeAbort = ctrl;
      try {
        const apiMatches = await fetchFontSuggestionsFromApi(clean, 6, ctrl.signal);
        if (token !== latestToken) return;
        const merged = [...localMatches];
        const seen = new Set(merged.map(f => f.id));
        apiMatches.forEach(f => {
          if (f && f.id && !seen.has(f.id)) {
            seen.add(f.id);
            merged.push(f);
            if (typeof fontsData !== 'undefined' && Array.isArray(fontsData) && !fontsData.some(x => x.id === f.id)) {
              fontsData.push(f);
            }
          }
        });
        paintMatches(clean, merged.slice(0, 6), false);
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        if (token === latestToken && localMatches.length === 0) {
          paintMatches(clean, [], false);
        }
      }
    }, 95);
  }

  inputEl.addEventListener('input', (e) => {
    const q = e.target.value.trim();
    updateSuggestions(q);
    if (clearBtnEl) clearBtnEl.classList.toggle('visible', Boolean(q));
  });

  inputEl.addEventListener('focus', () => {
    const q = inputEl.value.trim();
    if (q) updateSuggestions(q);
    else renderRecent();
  });

  inputEl.addEventListener('click', () => {
    if (!inputEl.value.trim()) renderRecent();
  });

  inputEl.addEventListener('keydown', (e) => {
    const items = Array.from(listEl.querySelectorAll('.search-dropdown-item[data-id], .search-dropdown-recent-item'));
    if (e.key === 'Escape') {
      dropdownEl.classList.remove('visible');
      activeIdx = -1;
      return;
    }
    if (e.key === 'ArrowDown' && items.length > 0) {
      e.preventDefault();
      if (!dropdownEl.classList.contains('visible')) dropdownEl.classList.add('visible');
      activeIdx = (activeIdx + 1) % items.length;
      items.forEach((it, idx) => it.classList.toggle('dropdown-keyboard-active', idx === activeIdx));
      items[activeIdx]?.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (e.key === 'ArrowUp' && items.length > 0) {
      e.preventDefault();
      activeIdx = (activeIdx - 1 + items.length) % items.length;
      items.forEach((it, idx) => it.classList.toggle('dropdown-keyboard-active', idx === activeIdx));
      items[activeIdx]?.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (e.key === 'Enter') {
      if (activeIdx >= 0 && items[activeIdx]) {
        e.preventDefault();
        items[activeIdx].click();
        activeIdx = -1;
        return;
      }
      const q = inputEl.value.trim();
      saveRecentSearch(q);
      dropdownEl.classList.remove('visible');
      activeIdx = -1;
      if (typeof onFooterSubmit === 'function') {
        e.preventDefault();
        onFooterSubmit(q);
      }
    }
  });

  if (footerEl) {
    footerEl.addEventListener('click', () => {
      const q = inputEl.value.trim();
      saveRecentSearch(q);
      dropdownEl.classList.remove('visible');
      if (typeof onFooterSubmit === 'function') onFooterSubmit(q);
    });
  }

  document.addEventListener('click', (e) => {
    const boundary = containerEl || inputEl.parentElement;
    if (boundary && !boundary.contains(e.target) && !dropdownEl.contains(e.target)) {
      dropdownEl.classList.remove('visible');
      activeIdx = -1;
    }
  });
}

let _fvSearchSuggestBound = false;
function bindSharedSearchAndSuggestions() {
  if (_fvSearchSuggestBound) return;
  _fvSearchSuggestBound = true;

  const handleGlobalSearchSubmit = (q) => {
    const isHome = window.location.pathname.endsWith('index.html') || window.location.pathname === '/' || window.location.pathname.endsWith('/');
    if (isHome) {
      if (typeof renderGrid === 'function' && typeof window.searchQuery !== 'undefined') {
        window.searchQuery = q;
        renderGrid(true);
      }
      const gridSection = document.getElementById("font-library-section") || document.getElementById("font-grid") || document.getElementById("main-content");
      if (gridSection) gridSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.location.href = `/index.html?search=${encodeURIComponent(q)}&scroll=true`;
    }
  };

  // Navbar search auto-suggest
  const searchInput = document.getElementById("search-input");
  const searchContainer = document.getElementById("search-container");
  const searchDropdown = document.getElementById("search-dropdown");
  const searchDropdownList = document.getElementById("search-dropdown-list");
  const searchDropdownFooter = document.getElementById("search-dropdown-footer");
  const searchDropdownTerm = document.getElementById("search-dropdown-term");
  const searchClearBtn = document.getElementById("search-clear-btn");

  if (searchInput && searchDropdown && searchDropdownList) {
    mountSearchAutoSuggest({
      inputEl: searchInput,
      containerEl: searchContainer,
      dropdownEl: searchDropdown,
      listEl: searchDropdownList,
      footerEl: searchDropdownFooter,
      termEl: searchDropdownTerm,
      clearBtnEl: searchClearBtn,
      onFooterSubmit: handleGlobalSearchSubmit
    });

    searchInput.addEventListener('input', (e) => {
      const q = e.target.value.trim();
      if (typeof renderGrid === "function" && typeof window.searchQuery !== "undefined") {
        window.searchQuery = q;
        renderGrid();
      }
    });

    searchClearBtn?.addEventListener("click", () => {
      searchInput.value = "";
      searchClearBtn.classList.remove("visible");
      searchDropdown.classList.remove("visible");
      if (typeof renderGrid === "function" && typeof window.searchQuery !== "undefined") {
        window.searchQuery = "";
        renderGrid();
      }
      searchInput.focus();
    });
  }

  // Hero search auto-suggest (on homepage)
  const heroSearchInput = document.getElementById("hero-search-input");
  const heroSearchForm = document.getElementById("hero-search-form");
  const heroSearchDropdown = document.getElementById("hero-search-dropdown");
  const heroSearchList = document.getElementById("hero-search-dropdown-list");
  const heroSearchFooter = document.getElementById("hero-search-dropdown-footer");
  const heroSearchTerm = document.getElementById("hero-search-dropdown-term");

  if (heroSearchInput && heroSearchDropdown && heroSearchList) {
    mountSearchAutoSuggest({
      inputEl: heroSearchInput,
      containerEl: heroSearchForm,
      dropdownEl: heroSearchDropdown,
      listEl: heroSearchList,
      footerEl: heroSearchFooter,
      termEl: heroSearchTerm,
      onFooterSubmit: handleGlobalSearchSubmit
    });
  }
}

// Global Favorites Logic
window.favoritesSet = new Set(JSON.parse(localStorage.getItem('fontvault-favorites') || '[]'));
window.toggleFavorite = function(fontId, btnElement) {
  const wasSaved = window.favoritesSet.has(fontId);
  if (wasSaved) {
    window.favoritesSet.delete(fontId);
    window.FontVaultSFX?.play("deselect");
    if (btnElement) {
      btnElement.classList.remove('active');
      const isHeartSVG = btnElement.querySelector('svg.heart-icon');
      if (isHeartSVG) {
        isHeartSVG.setAttribute('fill', 'none');
      }
      btnElement.style.color = 'var(--text-secondary)';
      if (btnElement.id !== 'btn-fd-download') btnElement.style.borderColor = 'var(--border-grey)';
    }
  } else {
    window.favoritesSet.add(fontId);
    window.FontVaultSFX?.play("select");
    if (btnElement) {
      btnElement.classList.add('active');
      const isHeartSVG = btnElement.querySelector('svg.heart-icon');
      if (isHeartSVG) {
        isHeartSVG.setAttribute('fill', 'currentColor');
      }
      btnElement.style.color = 'var(--signal-red)';
      btnElement.style.transform = 'scale(1.2)';
      setTimeout(() => { if (btnElement) btnElement.style.transform = 'scale(1)'; }, 200);
      if (btnElement.id !== 'btn-fd-download') btnElement.style.borderColor = 'var(--signal-red)';
    }
  }
  localStorage.setItem('fontvault-favorites', JSON.stringify([...window.favoritesSet]));
  
  if (window.FontVaultAnalytics) {
    const fontObj = typeof fontsData !== "undefined" ? fontsData.find(f => f.id === fontId) : null;
    const fontName = fontObj ? fontObj.name : fontId;
    window.FontVaultAnalytics.trackFavorite(fontName, window.favoritesSet.has(fontId));
  }
  
  if (typeof activeFilters !== 'undefined' && activeFilters["Favorites"] && typeof renderGrid === 'function') {
    renderGrid(true);
  }
};

// Navbar scroll effect (batched to prevent forced reflow)
(function setupNavbarScroll() {
  const navbar = document.getElementById("navbar");
  if (!navbar) return;

  let cachedHeroHeight = 300;
  let scrollRafId = null;

  const measureHeroHeight = () => {
    const hero = document.querySelector(".hero, .fp-hero-section");
    cachedHeroHeight = hero ? (hero.offsetHeight || 300) : 0;
  };

  const applyScrollClasses = () => {
    scrollRafId = null;
    const y = window.scrollY || window.pageYOffset || 0;
    const shouldCollapse = y > 80;
    const shouldMarkScrolled = cachedHeroHeight === 0 || y > Math.max(80, cachedHeroHeight - 80);

    navbar.classList.toggle("collapsed", shouldCollapse);
    navbar.classList.toggle("navbar-scrolled", shouldMarkScrolled);
  };

  const scheduleUpdate = () => {
    if (scrollRafId !== null) return;
    scrollRafId = requestAnimationFrame(applyScrollClasses);
  };

  const onResize = () => {
    if (scrollRafId !== null) cancelAnimationFrame(scrollRafId);
    scrollRafId = requestAnimationFrame(() => {
      measureHeroHeight();
      applyScrollClasses();
    });
  };

  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", onResize, { once: true });
  } else {
    onResize();
  }
})();

// Automatically initialize dynamic navbar and listeners on load
(function initSharedNavbar() {
  const runInit = () => {
    renderUniversalNavbar();
    setupSharedEventListeners();
    if (typeof loadCustomFontsFromSupabase === "function") {
      loadCustomFontsFromSupabase().catch(err => console.warn(err));
    }
  };
  
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", runInit);
  } else {
    runInit();
  }
})();

// ─────────────────────────────────────────────────
//  FRAMER-STYLE SCROLL REVEAL ENGINE (GPU Transform/Opacity)
// ─────────────────────────────────────────────────
(function initFramerMotionReveals() {
  const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced || typeof IntersectionObserver === "undefined") return;

  document.documentElement.classList.add("fv-motion-ready");

  const REVEAL_SELECTOR = [
    ".popular-pairings-section .fp-section-head",
    ".fp-specimen-card",
    ".why-exists-section .benefit-card",
    ".faq-info-col",
    ".faq-accordion-container",
    ".latest-posts-head",
    "#latest-posts .blog-card",
    ".newsletter-card",
    "footer .footer-content",
    ".collection-specimen-card",
    "#blog-posts-grid .blog-card",
    ".post-body"
  ].join(", ");

  const io = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting && entry.boundingClientRect.top > (window.innerHeight || 900)) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { root: null, rootMargin: "0px 0px 40px 0px", threshold: 0.01 });

  function observeFramerReveals(root = document) {
    const targets = Array.from(root.querySelectorAll(REVEAL_SELECTOR));
    const vh = window.innerHeight || 900;
    let staggerIdx = 0;

    targets.forEach(el => {
      if (el.dataset.fvObserved) return;
      el.dataset.fvObserved = "1";
      el.classList.add("fv-reveal");

      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.96) {
        el.classList.add("is-visible");
      } else {
        el.style.setProperty("--fv-stagger", `${(staggerIdx % 3) * 40}ms`);
        staggerIdx++;
        io.observe(el);
      }
    });
  }

  window.observeFramerReveals = observeFramerReveals;

  // Call shared search auto-suggest binding
  if (typeof bindSharedSearchAndSuggestions === "function") {
    bindSharedSearchAndSuggestions();
  }

  // Smooth page transitions + Font Detail Loader on same-origin navigation clicks
  window.addEventListener("pageshow", () => {
    document.documentElement.classList.remove("fv-page-leaving");
    const loader = document.getElementById("fv-font-loader-overlay");
    if (loader) {
      loader.classList.remove("is-active");
      loader.setAttribute("aria-hidden", "true");
    }
  });

  function extractFontTarget(linkEl, dest) {
    if (dest.origin !== window.location.origin) return null;
    if (dest.pathname.startsWith("/fonts/") && dest.pathname.length > "/fonts/".length) {
      const id = decodeURIComponent(dest.pathname.slice("/fonts/".length).split("/")[0]);
      if (!id) return null;
      const labelEl = linkEl.querySelector(".lab-specimen-name, .collection-specimen-name, .font-card-name");
      const nameHint = linkEl.dataset.fontName || (labelEl ? labelEl.textContent.trim() : "");
      return { fontId: id, nameHint, destUrl: dest.href };
    }
    if (dest.pathname.endsWith("/font.html") || dest.pathname === "/font.html") {
      const id = dest.searchParams.get("id");
      if (!id) return null;
      const labelEl = linkEl.querySelector(".lab-specimen-name, .collection-specimen-name, .font-card-name");
      const nameHint = linkEl.dataset.fontName || (labelEl ? labelEl.textContent.trim() : "");
      return { fontId: id, nameHint, destUrl: dest.href };
    }
    return null;
  }

  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest("a[href]");
    if (!link) return;
    const rawHref = link.getAttribute("href");
    if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) return;
    if (link.target && link.target !== "_self") return;
    let dest;
    try { dest = new URL(link.href, window.location.href); } catch { return; }
    if (dest.origin !== window.location.origin) return;
    if (dest.pathname === window.location.pathname && dest.search === window.location.search) return;

    const fontTarget = extractFontTarget(link, dest);
    if (fontTarget) {
      e.preventDefault();
      const matched = typeof fontsData !== "undefined" && Array.isArray(fontsData)
        ? fontsData.find(f => f.id === fontTarget.fontId)
        : null;
      window.navigateToFontDetails(matched || { id: fontTarget.fontId, name: fontTarget.nameHint || undefined }, fontTarget.destUrl);
      return;
    }

    e.preventDefault();
    document.documentElement.classList.add("fv-page-leaving");
    setTimeout(() => { window.location.href = dest.href; }, 110);
  });

  const boot = () => {
    observeFramerReveals(document);
    ["latest-posts", "blog-posts-grid", "collections-grid"].forEach(id => {
      const container = document.getElementById(id);
      if (!container) return;
      new MutationObserver(() => observeFramerReveals(container)).observe(container, { childList: true });
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();

// ─────────────────────────────────────────────────
//  FLOATING BMC SCROLL QR POPOVER (Framer Slide-Up + Slow Fade)
// ─────────────────────────────────────────────────
(function initBmcScrollQrPopover() {
  const BMC_QR_PATH =
    "M0,0h7v1h-7zM9,0h1v1h-1zM14,0h1v1h-1zM16,0h5v1h-5zM22,0h7v1h-7z" +
    "M0,1h1v1h-1zM6,1h1v1h-1zM8,1h2v1h-2zM11,1h3v1h-3zM15,1h3v1h-3zM20,1h1v1h-1zM22,1h1v1h-1zM28,1h1v1h-1z" +
    "M0,2h1v1h-1zM2,2h3v1h-3zM6,2h1v1h-1zM9,2h3v1h-3zM15,2h1v1h-1zM19,2h1v1h-1zM22,2h1v1h-1zM24,2h3v1h-3zM28,2h1v1h-1z" +
    "M0,3h1v1h-1zM2,3h3v1h-3zM6,3h1v1h-1zM8,3h2v1h-2zM11,3h1v1h-1zM15,3h1v1h-1zM17,3h1v1h-1zM22,3h1v1h-1zM24,3h3v1h-3zM28,3h1v1h-1z" +
    "M0,4h1v1h-1zM2,4h3v1h-3zM6,4h1v1h-1zM10,4h1v1h-1zM12,4h2v1h-2zM16,4h5v1h-5zM22,4h1v1h-1zM24,4h3v1h-3zM28,4h1v1h-1z" +
    "M0,5h1v1h-1zM6,5h1v1h-1zM8,5h1v1h-1zM10,5h1v1h-1zM13,5h4v1h-4zM22,5h1v1h-1zM28,5h1v1h-1z" +
    "M0,6h7v1h-7zM8,6h1v1h-1zM10,6h1v1h-1zM12,6h1v1h-1zM14,6h1v1h-1zM16,6h1v1h-1zM18,6h1v1h-1zM20,6h1v1h-1zM22,6h7v1h-7z" +
    "M12,7h2v1h-2zM15,7h2v1h-2zM19,7h2v1h-2z" +
    "M0,8h5v1h-5zM6,8h5v1h-5zM12,8h1v1h-1zM14,8h1v1h-1zM17,8h3v1h-3zM21,8h1v1h-1zM23,8h1v1h-1zM25,8h1v1h-1zM27,8h1v1h-1z" +
    "M0,9h2v1h-2zM3,9h1v1h-1zM5,9h1v1h-1zM7,9h3v1h-3zM16,9h4v1h-4zM21,9h4v1h-4zM28,9h1v1h-1z" +
    "M1,10h6v1h-6zM9,10h1v1h-1zM11,10h2v1h-2zM15,10h3v1h-3zM20,10h1v1h-1zM23,10h2v1h-2z" +
    "M1,11h3v1h-3zM5,11h1v1h-1zM7,11h1v1h-1zM9,11h3v1h-3zM14,11h3v1h-3zM20,11h1v1h-1zM23,11h1v1h-1zM25,11h1v1h-1zM27,11h1v1h-1z" +
    "M1,12h1v1h-1zM4,12h1v1h-1zM6,12h1v1h-1zM8,12h2v1h-2zM11,12h1v1h-1zM15,12h3v1h-3zM25,12h2v1h-2z" +
    "M0,13h2v1h-2zM3,13h1v1h-1zM5,13h1v1h-1zM9,13h2v1h-2zM12,13h3v1h-3zM16,13h1v1h-1zM18,13h7v1h-7zM28,13h1v1h-1z" +
    "M0,14h1v1h-1zM2,14h1v1h-1zM4,14h4v1h-4zM10,14h1v1h-1zM13,14h4v1h-4zM18,14h1v1h-1zM20,14h2v1h-2zM23,14h4v1h-4z" +
    "M0,15h1v1h-1zM2,15h2v1h-2zM7,15h1v1h-1zM10,15h1v1h-1zM12,15h2v1h-2zM20,15h1v1h-1zM27,15h1v1h-1z" +
    "M0,16h2v1h-2zM3,16h1v1h-1zM5,16h5v1h-5zM12,16h1v1h-1zM14,16h1v1h-1zM17,16h1v1h-1zM23,16h1v1h-1zM25,16h2v1h-2z" +
    "M0,17h1v1h-1zM8,17h1v1h-1zM10,17h1v1h-1zM16,17h1v1h-1zM18,17h7v1h-7zM26,17h1v1h-1zM28,17h1v1h-1z" +
    "M0,18h1v1h-1zM3,18h1v1h-1zM5,18h3v1h-3zM11,18h2v1h-2zM15,18h4v1h-4zM21,18h1v1h-1zM23,18h2v1h-2zM26,18h1v1h-1z" +
    "M0,19h1v1h-1zM2,19h4v1h-4zM7,19h3v1h-3zM11,19h1v1h-1zM14,19h3v1h-3zM18,19h3v1h-3zM22,19h3v1h-3zM27,19h1v1h-1z" +
    "M0,20h1v1h-1zM3,20h1v1h-1zM6,20h1v1h-1zM8,20h1v1h-1zM10,20h2v1h-2zM15,20h1v1h-1zM17,20h1v1h-1zM20,20h5v1h-5zM26,20h3v1h-3z" +
    "M8,21h1v1h-1zM12,21h3v1h-3zM16,21h3v1h-3zM20,21h1v1h-1zM24,21h5v1h-5z" +
    "M0,22h7v1h-7zM8,22h1v1h-1zM13,22h3v1h-3zM18,22h3v1h-3zM22,22h1v1h-1zM24,22h3v1h-3z" +
    "M0,23h1v1h-1zM6,23h1v1h-1zM9,23h1v1h-1zM12,23h2v1h-2zM15,23h1v1h-1zM18,23h3v1h-3zM24,23h1v1h-1z" +
    "M0,24h1v1h-1zM2,24h3v1h-3zM6,24h1v1h-1zM8,24h1v1h-1zM12,24h1v1h-1zM14,24h1v1h-1zM17,24h1v1h-1zM20,24h5v1h-5zM26,24h1v1h-1z" +
    "M0,25h1v1h-1zM2,25h3v1h-3zM6,25h1v1h-1zM8,25h1v1h-1zM10,25h1v1h-1zM16,25h3v1h-3zM20,25h1v1h-1zM23,25h1v1h-1zM25,25h4v1h-4z" +
    "M0,26h1v1h-1zM2,26h3v1h-3zM6,26h1v1h-1zM8,26h1v1h-1zM10,26h3v1h-3zM15,26h2v1h-2zM18,26h2v1h-2zM21,26h7v1h-7z" +
    "M0,27h1v1h-1zM6,27h1v1h-1zM8,27h1v1h-1zM11,27h1v1h-1zM14,27h1v1h-1zM20,27h1v1h-1zM22,27h1v1h-1zM25,27h1v1h-1zM27,27h1v1h-1z" +
    "M0,28h7v1h-7zM8,28h1v1h-1zM10,28h2v1h-2zM15,28h3v1h-3zM19,28h1v1h-1zM22,28h1v1h-1zM24,28h1v1h-1zM26,28h1v1h-1z";

  function setup() {
    const container = document.getElementById("fv-bmc-floating");
    if (!container || document.getElementById("fv-bmc-qr-dock")) return;

    const bmcScript = container.querySelector('script[data-slug]');
    const slug = (bmcScript && bmcScript.getAttribute("data-slug")) || "abhishekumar";
    const bmcUrl = `https://buymeacoffee.com/${encodeURIComponent(slug)}`;

    const dock = document.createElement("div");
    dock.className = "fv-bmc-qr-dock";
    dock.id = "fv-bmc-qr-dock";
    dock.setAttribute("aria-hidden", "true");
    dock.innerHTML = `
      <div class="fv-bmc-qr-collapse">
        <div class="fv-bmc-qr-stage">
          <a class="fv-bmc-qr-card" href="${fvEscapeHtml(bmcUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Scan QR code to buy me a coffee">
            <div class="fv-bmc-qr-frame">
              <svg class="fv-bmc-qr-svg" viewBox="-2 -2 33 33" shape-rendering="crispEdges" role="img" aria-label="Buy Me a Coffee QR code">
                <rect x="-2" y="-2" width="33" height="33" fill="#FFFFFF" />
                <path fill="#020817" d="${BMC_QR_PATH}" />
              </svg>
            </div>
            <div class="fv-bmc-qr-caption">
              <span class="fv-bmc-qr-eyebrow">SCAN TO SUPPORT</span>
              <span class="fv-bmc-qr-sub">Buy me a coffee</span>
            </div>
          </a>
        </div>
      </div>
    `;

    container.prepend(dock);

    const SCROLL_STOP_DELAY_MS = 1000;
    const bootAt = typeof performance !== "undefined" ? performance.now() : Date.now();
    let collapseTimer = null;
    let isPointerInside = false;
    let lastScrollY = window.scrollY || window.pageYOffset || 0;

    const showQr = () => {
      if (collapseTimer) {
        clearTimeout(collapseTimer);
        collapseTimer = null;
      }
      if (!container.classList.contains("is-qr-visible")) {
        container.classList.add("is-qr-visible");
        dock.setAttribute("aria-hidden", "false");
      }
    };

    const collapseQr = () => {
      if (collapseTimer) {
        clearTimeout(collapseTimer);
        collapseTimer = null;
      }
      if (isPointerInside) return;
      container.classList.remove("is-qr-visible");
      dock.setAttribute("aria-hidden", "true");
    };

    const scheduleCollapse = () => {
      if (collapseTimer) clearTimeout(collapseTimer);
      collapseTimer = setTimeout(collapseQr, SCROLL_STOP_DELAY_MS);
    };

    window.addEventListener("scroll", () => {
      const currentY = window.scrollY || window.pageYOffset || 0;
      const delta = Math.abs(currentY - lastScrollY);
      lastScrollY = currentY;

      const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - bootAt;
      if (delta < 2 && elapsed < 200) return;

      showQr();
      scheduleCollapse();
    }, { passive: true });

    dock.addEventListener("mouseenter", () => {
      isPointerInside = true;
      if (collapseTimer) {
        clearTimeout(collapseTimer);
        collapseTimer = null;
      }
    });

    dock.addEventListener("mouseleave", () => {
      isPointerInside = false;
      scheduleCollapse();
    });

    dock.addEventListener("focusin", () => {
      isPointerInside = true;
      if (collapseTimer) {
        clearTimeout(collapseTimer);
        collapseTimer = null;
      }
    });

    dock.addEventListener("focusout", (e) => {
      if (dock.contains(e.relatedTarget)) return;
      isPointerInside = false;
      scheduleCollapse();
    });

    window.addEventListener("pagehide", collapseQr, { passive: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setup, { once: true });
  } else {
    setup();
  }
})();
