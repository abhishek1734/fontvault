// =============================================================
//  FONTVAULT — api/fonts.js
//  Zero-Cost Paginated Multi-Source Font Catalog Endpoint
//  Reads pre-synced normalized JSON into warm Lambda memory
// =============================================================

const fs = require('fs');
const path = require('path');

let cachedIndex = null;
let cachedStats = null;

function loadData() {
  if (!cachedIndex) {
    const catalogPath = path.join(process.cwd(), 'data', 'catalog-index.json');
    if (fs.existsSync(catalogPath)) {
      cachedIndex = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
    } else {
      cachedIndex = { version: 2, total: 0, fonts: [] };
    }
  }
  if (!cachedStats) {
    const statsPath = path.join(process.cwd(), 'data', 'stats.json');
    if (fs.existsSync(statsPath)) {
      cachedStats = JSON.parse(fs.readFileSync(statsPath, 'utf8'));
    } else {
      cachedStats = { canonicalCount: cachedIndex.fonts.length, libraries: [], licenseCounts: {} };
    }
  }
  return { index: cachedIndex, stats: cachedStats };
}

function toClientCard(f) {
  const legacyProvider =
    f.primarySourceId === 'google-fonts' ? 'google'
    : f.primarySourceId === 'fontshare' ? 'fontshare'
    : f.primarySourceId === 'adobe-fonts' ? 'adobe'
    : f.primarySourceId;

  const primarySrc = (f.sources || []).find(s => s.sourceId === f.defaultPreviewSourceId) || f.sources?.[0];
  return {
    id: f.canonicalId,
    canonicalId: f.canonicalId,
    slug: f.slug,
    name: f.name,
    provider: legacyProvider,
    primarySourceId: f.primarySourceId,
    defaultPreviewSourceId: f.defaultPreviewSourceId,
    sources: f.sources,
    designer: (f.designers || []).join(', ') || f.foundry,
    designers: f.designers,
    foundry: f.foundry,
    year: f.year,
    stylesCount: f.stylesCount,
    weights: f.weights,
    hasItalic: f.hasItalic,
    isVariable: f.isVariable,
    axes: f.axes,
    subsets: f.subsets,
    languages: f.languages,
    description: f.description,
    availability: f.availability,
    license: f.license,
    mood: f.mood,
    moods: f.moods,
    useCase: f.useCase,
    useCases: f.useCases,
    style: f.category,
    category: f.category,
    downloadUrl: primarySrc?.externalUrl || '',
    previewAllowed: f.previewAllowed,
    downloadAllowed: f.downloadAllowed,
    proxyAllowed: f.proxyAllowed,
    preview: primarySrc?.preview || null,
    adobeCssUrl: primarySrc?.preview?.mode === 'authorized-kit' ? primarySrc.preview.stylesheetUrl : undefined,
    localUrl: f.localUrl || undefined,
    cssFamily: f.cssFamily,
    tags: f.tags,
    pairsWith: f.pairsWith,
    popularity: f.popularity
  };
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { index, stats } = loadData();
  const fonts = index.fonts || [];
  const query = req.query || {};

  // Single font lookup by id/slug
  if (query.id) {
    const rawId = String(query.id).toLowerCase().trim();
    const match = fonts.find(f =>
      f.canonicalId === rawId ||
      f.slug === rawId ||
      f.name.toLowerCase().replace(/\s+/g, '-') === rawId ||
      `adobe-${f.slug}` === rawId
    );
    if (!match) {
      return res.status(404).json({ error: 'Font not found' });
    }
    return res.status(200).json({ font: toClientCard(match), stats });
  }

  // Facet / stats metadata only
  if (query.meta === '1') {
    return res.status(200).json({ stats });
  }

  // Filter pipeline
  const rawSearch = query.q || query.search;
  const q = rawSearch ? String(rawSearch).toLowerCase().trim() : '';
  const sources = query.source
    ? String(query.source).split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
    : [];
  const licenses = query.license
    ? String(query.license).split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
    : [];
  const commercial = query.commercial === 'true';
  const variableOnly = query.variable === 'true';
  const previewableOnly = query.previewable === 'true';
  const primaryOnly = query.primaryOnly === 'true';
  const style = query.style ? String(query.style).toLowerCase().trim() : '';
  const moods = query.mood
    ? String(query.mood).split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
    : [];
  const useCase = query.useCase ? String(query.useCase).toLowerCase().trim() : '';
  const availability = query.availability ? String(query.availability).toLowerCase().trim() : '';

  const filtered = fonts.filter(f => {
    if (sources.length > 0 && !sources.includes('all')) {
      if (primaryOnly) {
        if (!sources.includes(String(f.primarySourceId || '').toLowerCase())) return false;
      } else {
        const fSources = (f.sources || []).map(s => s.sourceId.toLowerCase());
        if (!sources.some(src => fSources.includes(src))) return false;
      }
    }
    if (licenses.length > 0 && !licenses.includes('all')) {
      const spdx = String(f.license?.spdx || '').toLowerCase();
      if (!licenses.includes(spdx)) return false;
    }
    if (commercial && f.license?.commercialUse !== true) return false;
    if (variableOnly && !f.isVariable) return false;
    if (previewableOnly && !f.previewAllowed) return false;

    if (style && style !== 'all' && String(f.category || '').toLowerCase() !== style) return false;
    if (moods.length > 0) {
      const fMoods = (f.moods || [f.mood]).filter(Boolean).map(m => m.toLowerCase());
      if (!moods.some(m => fMoods.includes(m))) return false;
    }
    if (useCase && useCase !== 'all') {
      const fUses = (f.useCases || [f.useCase]).filter(Boolean).map(u => u.toLowerCase());
      if (!fUses.includes(useCase)) return false;
    }
    if (availability && availability !== 'all') {
      if (availability === 'custom') {
        if (f.primarySourceId !== 'custom') return false;
      } else if (String(f.availability || '').toLowerCase() !== availability) {
        return false;
      }
    }

    if (q) {
      const hay = [
        f.name,
        f.foundry,
        ...(f.designers || []),
        f.category,
        f.license?.spdx,
        f.license?.label,
        ...(f.sources || []).map(s => s.sourceName),
        ...(f.tags || [])
      ].filter(Boolean).join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const page = Math.max(1, parseInt(query.page || '1', 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit || '24', 10) || 24));
  const offset = (page - 1) * limit;
  const pageItems = filtered.slice(offset, offset + limit).map(toClientCard);

  return res.status(200).json({
    total: filtered.length,
    catalogTotal: fonts.length,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
    items: pageItems,
    stats
  });
};
