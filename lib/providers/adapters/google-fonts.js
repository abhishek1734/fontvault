// =============================================================
//  Adapter 1: Google Fonts
//  Official Developer API v1 (with optional GOOGLE_FONTS_API_KEY)
//  + Free Official Metadata API fallback (fonts.google.com/metadata/fonts)
// =============================================================

const { createNormalizedFont, resolveLicense } = require('../schema');
const { fetchJson } = require('../utils');

function mapGoogleCategory(raw) {
  const s = String(raw || '').toUpperCase();
  if (s === 'SERIF') return 'Serif';
  if (s === 'SANS_SERIF' || s === 'SANS SERIF') return 'Sans-Serif';
  if (s === 'DISPLAY') return 'Display';
  if (s === 'HANDWRITING') return 'Script';
  if (s === 'MONOSPACE') return 'Monospace';
  return 'Sans-Serif';
}

function buildGoogleCss2Url(familyName, weights, hasItalic, axes) {
  const encoded = encodeURIComponent(familyName).replace(/%20/g, '+');
  const wghtAxis = (axes || []).find(a => a.tag === 'wght');
  if (wghtAxis && wghtAxis.min < wghtAxis.max) {
    const range = `${Math.round(wghtAxis.min)}..${Math.round(wghtAxis.max)}`;
    return hasItalic
      ? `https://fonts.googleapis.com/css2?family=${encoded}:ital,wght@0,${range};1,${range}&display=swap`
      : `https://fonts.googleapis.com/css2?family=${encoded}:wght@${range}&display=swap`;
  }
  const uniq = Array.from(new Set(weights && weights.length ? weights : [400])).sort((a, b) => a - b);
  return `https://fonts.googleapis.com/css2?family=${encoded}:wght@${uniq.join(';')}&display=swap`;
}

async function fetchCatalog() {
  const items = [];
  const apiKey = process.env.GOOGLE_FONTS_API_KEY;
  let apiFamiliesMap = new Map();

  // Optional official v1 API when GOOGLE_FONTS_API_KEY is supplied in server env
  if (apiKey) {
    try {
      const v1 = await fetchJson(`https://www.googleapis.com/webfonts/v1/webfonts?key=${encodeURIComponent(apiKey)}&capability=VF&sort=popularity`);
      for (const f of (v1.items || [])) {
        apiFamiliesMap.set(f.family, f);
      }
    } catch (err) {
      console.warn('[google-fonts] v1 API error, falling back to public metadata API:', err.message);
    }
  }

  // Official zero-cost public Google Fonts metadata feed
  const meta = await fetchJson('https://fonts.google.com/metadata/fonts', { timeoutMs: 30000 });
  const axisMetaMap = new Map((meta.axisRegistry || []).map(a => [a.tag, a.displayName]));
  const list = meta.familyMetadataList || [];

  for (let idx = 0; idx < list.length; idx++) {
    const f = list[idx];
    if (!f.family) continue;
    // Skip proprietary/brand icon packages if marked non-open-source
    const isOpenSource = f.isOpenSource !== false && !f.isBrandFont;
    const license = isOpenSource ? resolveLicense('OFL-1.1') : resolveLicense('Unverified');

    const fontKeys = Object.keys(f.fonts || {});
    const weightsSet = new Set();
    let hasItalic = false;
    for (const k of fontKeys) {
      if (k.endsWith('i')) hasItalic = true;
      const w = parseInt(k.replace('i', ''), 10);
      if (Number.isFinite(w)) weightsSet.add(w);
    }

    const v1Item = apiFamiliesMap.get(f.family);
    const axes = (f.axes || (v1Item && v1Item.axes) || []).map(a => ({
      tag: a.tag,
      name: axisMetaMap.get(a.tag) || a.tag,
      min: a.min ?? a.start,
      max: a.max ?? a.end,
      default: a.defaultValue ?? 400
    }));

    const weights = Array.from(weightsSet).sort((a, b) => a - b);
    const stylesCount = fontKeys.length || weights.length || 1;
    const category = mapGoogleCategory(f.category || (v1Item && v1Item.category));
    const specimenUrl = `https://fonts.google.com/specimen/${encodeURIComponent(f.family).replace(/%20/g, '+')}`;

    items.push(createNormalizedFont({
      name: f.family,
      sourceId: 'google-fonts',
      sourceName: 'Google Fonts',
      foundry: (f.designers && f.designers[0]) || 'Google Fonts',
      designers: f.designers || [],
      category,
      year: f.dateAdded ? String(f.dateAdded).slice(0, 4) : '',
      popularity: Math.max(0, 2500 - (f.popularity || idx)),
      isVariable: axes.length > 0,
      axes,
      weights: weights.length ? weights : [400],
      hasItalic,
      stylesCount,
      subsets: (f.subsets || []).filter(s => s !== 'menu'),
      languages: (f.subsets || []).filter(s => s !== 'menu'),
      externalUrl: specimenUrl,
      license,
      previewAllowed: isOpenSource,
      preview: isOpenSource ? {
        mode: 'google-css2',
        stylesheetUrl: buildGoogleCss2Url(f.family, weights, hasItalic, axes)
      } : null,
      downloadAllowed: isOpenSource,
      download: {
        mode: isOpenSource ? 'official-zip-or-link' : 'external-link',
        url: specimenUrl,
        proxyAllowed: isOpenSource
      },
      tags: ['google-fonts', category.toLowerCase(), ...(axes.length ? ['variable'] : [])]
    }));
  }

  return items;
}

module.exports = {
  id: 'google-fonts',
  name: 'Google Fonts',
  tier: 'api',
  fetchCatalog
};
