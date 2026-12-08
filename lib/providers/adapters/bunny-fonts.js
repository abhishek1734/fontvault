// =============================================================
//  Adapter 13: Bunny Fonts
//  Official Privacy-First JSON API (https://fonts.bunny.net/list)
// =============================================================

const { createNormalizedFont, resolveLicense } = require('../schema');
const { fetchJson } = require('../utils');

async function fetchCatalog() {
  const data = await fetchJson('https://fonts.bunny.net/list', { timeoutMs: 30000 });
  const entries = Object.entries(data || {});

  return entries.map(([slug, f]) => {
    const weights = Array.isArray(f.weights) && f.weights.length ? f.weights : [400];
    const hasItalic = Array.isArray(f.styles) && f.styles.includes('italic');
    const isVariable = Boolean(f.isVariable);
    const name = f.familyName || slug;
    const license = resolveLicense('OFL-1.1');
    const specimenUrl = `https://fonts.bunny.net/family/${encodeURIComponent(slug)}`;
    const cssUrl = `https://fonts.bunny.net/css?family=${encodeURIComponent(slug)}:${weights.join(',')}&display=swap`;

    return createNormalizedFont({
      name,
      slug,
      sourceId: 'bunny-fonts',
      sourceName: 'Bunny Fonts',
      foundry: 'Bunny Fonts (GDPR Mirror)',
      designers: [],
      category: f.category || 'Sans-Serif',
      isVariable,
      axes: isVariable ? [{ tag: 'wght', name: 'Weight', min: weights[0] || 100, max: weights[weights.length - 1] || 900, default: 400 }] : [],
      weights,
      hasItalic,
      stylesCount: weights.length * (hasItalic ? 2 : 1),
      subsets: Object.keys(f.variants || { latin: 1 }),
      languages: Object.keys(f.variants || { latin: 1 }),
      externalUrl: specimenUrl,
      license,
      previewAllowed: true,
      preview: {
        mode: 'css-stylesheet',
        stylesheetUrl: cssUrl
      },
      downloadAllowed: true,
      download: {
        mode: 'external-link',
        url: specimenUrl,
        proxyAllowed: false
      },
      tags: ['bunny-fonts', 'privacy-first', ...(isVariable ? ['variable'] : [])]
    });
  });
}

module.exports = {
  id: 'bunny-fonts',
  name: 'Bunny Fonts',
  tier: 'api',
  fetchCatalog
};
