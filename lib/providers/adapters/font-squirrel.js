// =============================================================
//  Adapter 10: Font Squirrel
//  Official JSON API (https://www.fontsquirrel.com/api/fontlist/all)
//  + Graceful Verified Fallback if API Challenge Returned
// =============================================================

const { createNormalizedFont, resolveLicense } = require('../schema');
const { loadCuratedManifestEntries } = require('../utils');

async function fetchCatalog() {
  try {
    const res = await fetch('https://www.fontsquirrel.com/api/fontlist/all', {
      headers: {
        'User-Agent': 'FontVault-Aggregator/2.0',
        'Accept': 'application/json'
      }
    });
    const ct = res.headers.get('content-type') || '';
    const text = await res.text();
    if (res.ok && ct.includes('json') && text.trim().startsWith('[')) {
      const list = JSON.parse(text);
      return list.slice(0, 400).map(item => {
        const slug = item.family_urlname;
        const specimenUrl = `https://www.fontsquirrel.com/fonts/${slug}`;
        // JSON list endpoint omits exact license string; keep Unverified until verified or merged with upstream OFL
        return createNormalizedFont({
          name: item.family_name,
          slug,
          sourceId: 'font-squirrel',
          sourceName: 'Font Squirrel',
          foundry: item.foundry_name || 'Font Squirrel Listed Foundry',
          category: item.classification || 'Sans-Serif',
          stylesCount: Number(item.family_count) || 1,
          externalUrl: specimenUrl,
          license: resolveLicense('Unverified'),
          previewAllowed: false,
          downloadAllowed: true,
          download: { mode: 'external-link', url: specimenUrl, proxyAllowed: false }
        });
      });
    }
  } catch (err) {
    console.warn('[font-squirrel] API unavailable, loading verified manifest:', err.message);
  }
  return loadCuratedManifestEntries('font-squirrel', 'Font Squirrel');
}

module.exports = {
  id: 'font-squirrel',
  name: 'Font Squirrel',
  tier: 'api-curated',
  fetchCatalog
};
