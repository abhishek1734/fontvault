// =============================================================
//  Adapter 2: Fontshare (Indian Type Foundry)
//  Official Public v2 Catalog API (https://api.fontshare.com/v2/fonts)
// =============================================================

const { createNormalizedFont, resolveLicense } = require('../schema');
const { fetchJson } = require('../utils');

async function fetchCatalog() {
  const all = [];
  let offset = 0;
  const limit = 100;
  let hasMore = true;

  while (hasMore && offset < 1000) {
    const page = await fetchJson(`https://api.fontshare.com/v2/fonts?offset=${offset}&limit=${limit}`);
    const batch = page.fonts || [];
    all.push(...batch);
    hasMore = Boolean(page.has_more) && batch.length > 0;
    offset += limit;
  }

  return all.map(f => {
    const slug = f.slug;
    const license = resolveLicense(f.license_type || 'itf_ffl');
    const isOfl = license.spdx === 'OFL-1.1';
    const designers = (f.designers || []).map(d => d.name).filter(Boolean);
    const weights = Array.from(new Set((f.styles || []).map(s => Number(s.weight?.number || s.weight?.weight)).filter(Boolean))).sort((a, b) => a - b);
    const hasItalic = (f.styles || []).some(s => Boolean(s.is_italic));
    const axes = (f.axes || []).map(a => ({
      tag: a.tag || 'wght',
      name: a.name || a.tag || 'Axis',
      min: a.min ?? 100,
      max: a.max ?? 900,
      default: a.default ?? 400
    }));
    const isVariable = axes.length > 0 || (f.styles || []).some(s => s.is_variable);
    const cleanStory = String(f.story || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
    const specimenUrl = `https://www.fontshare.com/fonts/${slug}`;
    const officialDownloadUrl = `https://api.fontshare.com/v2/fonts/download/${slug}`;

    return createNormalizedFont({
      name: f.name,
      slug,
      sourceId: 'fontshare',
      sourceName: 'Fontshare',
      foundry: f.publisher?.name || 'Indian Type Foundry',
      designers,
      category: f.category || 'Sans-Serif',
      description: cleanStory.slice(0, 260),
      year: f.inserted_at ? String(f.inserted_at).slice(0, 4) : '',
      popularity: Math.min(2000, Math.round((f.views || 0) / 10)),
      isVariable,
      axes,
      weights: weights.length ? weights : [400],
      hasItalic,
      stylesCount: (f.styles || []).length || weights.length || 1,
      subsets: [f.script || 'latin'],
      languages: [f.script ? f.script[0].toUpperCase() + f.script.slice(1) : 'Latin'],
      externalUrl: specimenUrl,
      license,
      previewAllowed: true,
      preview: {
        mode: 'fontshare-css2',
        stylesheetUrl: `https://api.fontshare.com/v2/css?f[]=${encodeURIComponent(slug)}@${(weights.length ? weights : [400]).join(',')}&display=swap`
      },
      downloadAllowed: true,
      // ITF Free License forbids modifying/repackaging files via proxy; link directly to Fontshare download endpoint for ITF, proxy allowed only for OFL
      download: {
        mode: isOfl ? 'official-link-or-zip' : 'official-external-download',
        url: officialDownloadUrl,
        proxyAllowed: isOfl
      },
      tags: ['fontshare', ...(f.font_tags || []).map(t => String(t.name || '').toLowerCase()).filter(Boolean)]
    });
  });
}

module.exports = {
  id: 'fontshare',
  name: 'Fontshare',
  tier: 'api',
  fetchCatalog
};
