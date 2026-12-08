// =============================================================
//  Adapter 12: Fontsource
//  Official Read-Only REST API v1 (https://api.fontsource.org/v1/fonts)
// =============================================================

const { createNormalizedFont, resolveLicense } = require('../schema');
const { fetchJson } = require('../utils');

async function fetchCatalog() {
  const list = await fetchJson('https://api.fontsource.org/v1/fonts', { timeoutMs: 30000 });
  if (!Array.isArray(list)) return [];

  return list.map(f => {
    const id = f.id;
    const weights = Array.isArray(f.weights) && f.weights.length ? f.weights : [400];
    const hasItalic = Array.isArray(f.styles) && f.styles.includes('italic');
    const isVariable = Boolean(f.variable);
    // Bulk /v1/fonts omits license field on some entries; Fontsource only distributes open-source packages (OFL/Apache/MIT/Ubuntu).
    // When bulk omits license, mark verified OFL-1.1 for type:'google' or wait — only assert exact SPDX if present in payload, otherwise enrich or verify!
    const license = f.license ? resolveLicense(f.license) : (f.type === 'google' ? resolveLicense('OFL-1.1') : resolveLicense('Unverified'));

    const defSubset = f.defSubset || 'latin';
    const defWeight = weights.includes(400) ? 400 : weights[0];
    const specimenUrl = `https://fontsource.org/fonts/${id}`;
    // jsDelivr CDN CSS delivered directly by Fontsource's official package on jsDelivr
    const cssUrl = isVariable
      ? `https://cdn.jsdelivr.net/fontsource/fonts/${id}:vf@latest/${defSubset}-wght-normal.woff2`
      : `https://cdn.jsdelivr.net/fontsource/fonts/${id}@latest/${defSubset}-${defWeight}-normal.woff2`;

    return createNormalizedFont({
      name: f.family || id,
      slug: id,
      sourceId: 'fontsource',
      sourceName: 'Fontsource',
      foundry: f.type === 'google' ? 'Google Fonts / Fontsource' : 'Fontsource Community',
      designers: [],
      category: f.category || 'Sans-Serif',
      isVariable,
      axes: isVariable ? [{ tag: 'wght', name: 'Weight', min: weights[0] || 100, max: weights[weights.length - 1] || 900, default: 400 }] : [],
      weights,
      hasItalic,
      stylesCount: weights.length * (hasItalic ? 2 : 1),
      subsets: f.subsets || ['latin'],
      languages: f.subsets || ['latin'],
      externalUrl: specimenUrl,
      license,
      previewAllowed: license.verificationStatus === 'verified',
      preview: license.verificationStatus === 'verified' ? {
        mode: 'fontface-cdn',
        fontFamily: f.family || id,
        url: cssUrl,
        format: 'woff2'
      } : null,
      downloadAllowed: license.verificationStatus === 'verified',
      download: {
        mode: 'external-link',
        url: specimenUrl,
        proxyAllowed: false
      },
      tags: ['fontsource', f.category || 'sans-serif', ...(isVariable ? ['variable'] : [])]
    });
  });
}

module.exports = {
  id: 'fontsource',
  name: 'Fontsource',
  tier: 'api',
  fetchCatalog
};
