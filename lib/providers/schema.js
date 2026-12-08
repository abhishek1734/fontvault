// =============================================================
//  FONTVAULT — lib/providers/schema.js
//  Canonical Multi-Source Font Schema, License Policy & Gates
// =============================================================

const LIBRARY_REGISTRY = [
  { id: 'google-fonts', name: 'Google Fonts', tier: 'api', homepage: 'https://fonts.google.com', freeZeroCost: true },
  { id: 'fontshare', name: 'Fontshare', tier: 'api', homepage: 'https://www.fontshare.com', freeZeroCost: true },
  { id: 'adobe-fonts', name: 'Adobe Fonts', tier: 'restricted-metadata', homepage: 'https://fonts.adobe.com', freeZeroCost: true },
  { id: 'velvetyne', name: 'Velvetyne', tier: 'git-repo', homepage: 'https://velvetyne.fr', freeZeroCost: true },
  { id: 'collletttivo', name: 'Collletttivo', tier: 'git-repo', homepage: 'https://www.collletttivo.it', freeZeroCost: true },
  { id: 'league-of-moveable-type', name: 'The League of Moveable Type', tier: 'git-repo', homepage: 'https://www.theleagueofmoveabletype.com', freeZeroCost: true },
  { id: 'uncut', name: 'UNCUT', tier: 'curated', homepage: 'https://uncut.wtf', freeZeroCost: true },
  { id: 'open-foundry', name: 'Open Foundry', tier: 'curated', homepage: 'https://open-foundry.com', freeZeroCost: true },
  { id: 'free-faces', name: 'Free Faces', tier: 'curated', homepage: 'https://www.freefaces.gallery', freeZeroCost: true },
  { id: 'font-squirrel', name: 'Font Squirrel', tier: 'api-curated', homepage: 'https://www.fontsquirrel.com', freeZeroCost: true },
  { id: 'fonts-arena', name: 'Fonts Arena', tier: 'curated', homepage: 'https://fontsarena.com', freeZeroCost: true },
  { id: 'fontsource', name: 'Fontsource', tier: 'api', homepage: 'https://fontsource.org', freeZeroCost: true },
  { id: 'bunny-fonts', name: 'Bunny Fonts', tier: 'api', homepage: 'https://fonts.bunny.net', freeZeroCost: true },
  { id: 'use-and-modify', name: 'Use & Modify', tier: 'curated', homepage: 'https://usemodify.com', freeZeroCost: true },
  { id: 'omnibus-type', name: 'Omnibus-Type', tier: 'git-repo', homepage: 'https://www.omnibus-type.com', freeZeroCost: true },
  { id: 'indestructible-type', name: 'Indestructible Type', tier: 'git-repo', homepage: 'https://indestructibletype.com', freeZeroCost: true },
  { id: 'tunera', name: 'Tunera Type Foundry', tier: 'curated', homepage: 'https://www.tunera.xyz', freeZeroCost: true },
  { id: 'font-library', name: 'Font Library', tier: 'curated', homepage: 'https://fontlibrary.org', freeZeroCost: true }
];

const LICENSE_CATALOG = {
  'OFL-1.1': {
    spdx: 'OFL-1.1',
    label: 'SIL Open Font License 1.1',
    commercialUse: true,
    modificationAllowed: true,
    redistributionAllowed: true,
    verificationStatus: 'verified',
    licenseUrl: 'https://scripts.sil.org/OFL'
  },
  'Apache-2.0': {
    spdx: 'Apache-2.0',
    label: 'Apache License 2.0',
    commercialUse: true,
    modificationAllowed: true,
    redistributionAllowed: true,
    verificationStatus: 'verified',
    licenseUrl: 'https://www.apache.org/licenses/LICENSE-2.0'
  },
  'MIT': {
    spdx: 'MIT',
    label: 'MIT License',
    commercialUse: true,
    modificationAllowed: true,
    redistributionAllowed: true,
    verificationStatus: 'verified',
    licenseUrl: 'https://opensource.org/licenses/MIT'
  },
  'UFL-1.0': {
    spdx: 'UFL-1.0',
    label: 'Ubuntu Font License 1.0',
    commercialUse: true,
    modificationAllowed: true,
    redistributionAllowed: true,
    verificationStatus: 'verified',
    licenseUrl: 'https://ubuntu.com/legal/font-licence'
  },
  'GPL-with-FE': {
    spdx: 'GPL-with-FE',
    label: 'GNU GPL + Font Exception',
    commercialUse: true,
    modificationAllowed: true,
    redistributionAllowed: true,
    verificationStatus: 'verified',
    licenseUrl: 'https://www.gnu.org/licenses/gpl-faq.html#FontException'
  },
  'ITF-FFL': {
    spdx: 'ITF-FFL',
    label: 'ITF Free Font License',
    commercialUse: true,
    modificationAllowed: false,
    redistributionAllowed: false,
    verificationStatus: 'verified',
    licenseUrl: 'https://www.fontshare.com/licenses/itf-ffl'
  },
  'Adobe-CC': {
    spdx: 'Adobe-CC',
    label: 'Adobe Creative Cloud License',
    commercialUse: false,
    modificationAllowed: false,
    redistributionAllowed: false,
    verificationStatus: 'restricted',
    licenseUrl: 'https://www.adobe.com/products/type/font-licensing/licensing-faq.html'
  },
  'Personal-Only': {
    spdx: 'Personal-Only',
    label: 'Free for Personal Use',
    commercialUse: false,
    modificationAllowed: false,
    redistributionAllowed: false,
    verificationStatus: 'verified',
    licenseUrl: null
  },
  'Unverified': {
    spdx: 'Unverified',
    label: 'Unverified License (Verify at Source)',
    commercialUse: null,
    modificationAllowed: false,
    redistributionAllowed: false,
    verificationStatus: 'unverified',
    licenseUrl: null
  }
};

function slugify(str) {
  return String(str || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizeCategory(raw) {
  const s = String(raw || '').toLowerCase().trim();
  if (s.includes('mono') || s.includes('code')) return 'Monospace';
  if (s.includes('script') || s.includes('hand') || s.includes('cursive') || s.includes('callig')) return 'Script';
  if (s.includes('sans')) return 'Sans-Serif';
  if (s.includes('serif') || s.includes('slab')) return 'Serif';
  if (s.includes('display') || s.includes('blackletter') || s.includes('pixel')) return 'Display';
  return 'Sans-Serif';
}

function resolveLicense(rawLicense) {
  if (!rawLicense) return { ...LICENSE_CATALOG['Unverified'] };
  const s = String(rawLicense).trim().toLowerCase();
  if (s === 'ofl-1.1' || s === 'ofl' || s === 'sil_ofl' || s.includes('open font license') || s === 'sil-ofl') {
    return { ...LICENSE_CATALOG['OFL-1.1'] };
  }
  if (s.includes('apache')) return { ...LICENSE_CATALOG['Apache-2.0'] };
  if (s === 'mit' || s.includes('mit license')) return { ...LICENSE_CATALOG['MIT'] };
  if (s.includes('ubuntu') || s === 'ufl' || s === 'ufl-1.0') return { ...LICENSE_CATALOG['UFL-1.0'] };
  if (s.includes('gpl')) return { ...LICENSE_CATALOG['GPL-with-FE'] };
  if (s === 'itf_ffl' || s === 'itf-ffl' || s.includes('itf free')) return { ...LICENSE_CATALOG['ITF-FFL'] };
  if (s === 'adobe-cc' || s.includes('creative cloud')) return { ...LICENSE_CATALOG['Adobe-CC'] };
  if (s.includes('personal')) return { ...LICENSE_CATALOG['Personal-Only'] };
  return { ...LICENSE_CATALOG['Unverified'] };
}

function inferAvailability(licenseObj) {
  if (licenseObj.spdx === 'Adobe-CC') return 'Subscription';
  if (licenseObj.spdx === 'Personal-Only') return 'Free for Personal';
  if (licenseObj.verificationStatus === 'unverified') return 'Unverified';
  if (licenseObj.commercialUse === true) return 'Free';
  return 'Restricted';
}

function normalizeAxes(axes) {
  if (!Array.isArray(axes)) return [];
  return axes
    .filter(a => a && a.tag)
    .map(a => ({
      tag: String(a.tag),
      name: a.name || a.displayName || String(a.tag),
      min: Number.isFinite(Number(a.min)) ? Number(a.min) : 0,
      max: Number.isFinite(Number(a.max)) ? Number(a.max) : 1000,
      default: Number.isFinite(Number(a.default ?? a.defaultValue)) ? Number(a.default ?? a.defaultValue) : 400
    }));
}

function normalizeWeights(weights, axes) {
  const set = new Set();
  if (Array.isArray(weights)) {
    for (const w of weights) {
      const n = Number(w);
      if (Number.isFinite(n) && n >= 100 && n <= 1000) set.add(Math.round(n));
    }
  }
  const wghtAxis = (axes || []).find(a => a.tag === 'wght');
  if (wghtAxis && set.size <= 1) {
    for (let w = 100; w <= 900; w += 100) {
      if (w >= wghtAxis.min && w <= wghtAxis.max) set.add(w);
    }
  }
  if (set.size === 0) set.add(400);
  return Array.from(set).sort((a, b) => a - b);
}

/**
 * Normalize a verified raw source record into the unified FontVault record.
 */
function createNormalizedFont(input) {
  const name = String(input.name || '').trim();
  if (!name) throw new Error('Font entry requires a verified name');

  const sourceId = String(input.sourceId || '').trim();
  const sourceMeta = LIBRARY_REGISTRY.find(l => l.id === sourceId);
  const sourceName = input.sourceName || (sourceMeta ? sourceMeta.name : sourceId);

  const license = typeof input.license === 'object' && input.license.spdx
    ? { ...LICENSE_CATALOG['Unverified'], ...input.license }
    : resolveLicense(input.license);

  const axes = normalizeAxes(input.axes);
  const isVariable = Boolean(input.isVariable || axes.length > 0);
  const weights = normalizeWeights(input.weights, axes);

  // Strict enforcement: unauthorized or unverified assets never expose live proxy/download
  const isRestrictedSource = sourceId === 'adobe-fonts' || license.verificationStatus === 'restricted';
  const isVerified = license.verificationStatus === 'verified';

  const previewSpec = input.preview || null;
  const previewAllowed = Boolean(
    input.previewAllowed === true &&
    previewSpec &&
    (isVerified || previewSpec.mode === 'authorized-kit')
  );

  const downloadSpec = input.download || {
    mode: 'external-link',
    url: input.externalUrl || '',
    proxyAllowed: false
  };

  const proxyAllowed = Boolean(
    !isRestrictedSource &&
    isVerified &&
    license.redistributionAllowed === true &&
    downloadSpec.proxyAllowed === true
  );

  const downloadAllowed = Boolean(
    !isRestrictedSource &&
    isVerified &&
    input.downloadAllowed !== false
  );

  const slug = input.slug || slugify(name);
  const category = normalizeCategory(input.category || input.style);
  const moods = Array.isArray(input.moods) && input.moods.length > 0 ? input.moods : [inferMood(category)];
  const useCases = Array.isArray(input.useCases) && input.useCases.length > 0 ? input.useCases : [inferUseCase(category)];

  const sourceRecord = {
    sourceId,
    sourceName,
    externalUrl: input.externalUrl || '',
    licenseSpdx: license.spdx,
    licenseLabel: license.label,
    verificationStatus: license.verificationStatus,
    previewAllowed,
    downloadAllowed,
    proxyAllowed,
    preview: previewAllowed ? previewSpec : null,
    download: {
      mode: isRestrictedSource ? 'external-only' : (downloadSpec.mode || 'external-link'),
      url: downloadSpec.url || input.externalUrl || '',
      proxyAllowed
    }
  };

  return {
    canonicalId: slug,
    slug,
    name,
    foundry: input.foundry || sourceName,
    designers: Array.isArray(input.designers) ? input.designers.filter(Boolean) : (input.designer ? [input.designer] : []),
    category,
    style: category,
    subcategories: Array.isArray(input.subcategories) ? input.subcategories : [],
    moods,
    mood: moods[0],
    useCases,
    useCase: useCases[0],
    isVariable,
    axes,
    weights,
    hasItalic: Boolean(input.hasItalic),
    stylesCount: Number(input.stylesCount) || (weights.length * (input.hasItalic ? 2 : 1)),
    subsets: Array.isArray(input.subsets) && input.subsets.length > 0 ? input.subsets : ['latin'],
    languages: Array.isArray(input.languages) && input.languages.length > 0 ? input.languages : ['Latin'],
    description: input.description || '',
    year: input.year || '',
    popularity: Number(input.popularity) || 0,
    license,
    availability: inferAvailability(license),
    primarySourceId: sourceId,
    defaultPreviewSourceId: previewAllowed ? sourceId : null,
    sources: [sourceRecord],
    previewAllowed,
    downloadAllowed,
    proxyAllowed,
    tags: Array.isArray(input.tags) ? input.tags : [],
    pairsWith: Array.isArray(input.pairsWith) ? input.pairsWith : [],
    localUrl: input.localUrl || null,
    cssFamily: input.cssFamily || `'${name}', ${categoryToGeneric(category)}`
  };
}

function categoryToGeneric(category) {
  if (category === 'Serif') return 'serif';
  if (category === 'Monospace') return 'monospace';
  if (category === 'Script') return 'cursive';
  return 'sans-serif';
}

function inferMood(category) {
  if (category === 'Serif') return 'Editorial';
  if (category === 'Monospace') return 'Minimal';
  if (category === 'Script') return 'Elegant';
  if (category === 'Display') return 'Bold';
  return 'Modern';
}

function inferUseCase(category) {
  if (category === 'Serif') return 'Editorial';
  if (category === 'Monospace') return 'Web';
  if (category === 'Script') return 'Branding';
  if (category === 'Display') return 'Poster';
  return 'UI';
}

module.exports = {
  LIBRARY_REGISTRY,
  LICENSE_CATALOG,
  slugify,
  normalizeCategory,
  resolveLicense,
  inferAvailability,
  normalizeAxes,
  normalizeWeights,
  createNormalizedFont
};
