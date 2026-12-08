// =============================================================
//  Adapter 3: Adobe Fonts (Restricted Metadata-Only Adapter)
//  Official Typekit Public Library Metadata + Existing Kit Entries
//  STRICT COMPLIANCE: Never download, proxy, or cache binaries.
// =============================================================

const fs = require('fs');
const path = require('path');
const { createNormalizedFont, resolveLicense } = require('../schema');
const { fetchJson } = require('../utils');

async function fetchCatalog() {
  const results = [];
  const seenSlugs = new Set();

  // 1. Preserve verified existing Adobe Typekit kit entries from curated seed (without falsely marking Free/downloadable)
  const curatedSeedPath = path.join(__dirname, '..', 'curated', 'adobe-kit-verified.json');
  if (fs.existsSync(curatedSeedPath)) {
    const kitSeed = JSON.parse(fs.readFileSync(curatedSeedPath, 'utf8'));
    for (const item of kitSeed) {
      seenSlugs.add((item.slug || item.name).toLowerCase());
      results.push(createNormalizedFont({
        ...item,
        sourceId: 'adobe-fonts',
        sourceName: 'Adobe Fonts',
        license: resolveLicense('Adobe-CC'),
        // Previews allowed ONLY via official authorized Typekit CSS embed
        previewAllowed: Boolean(item.adobeCssUrl),
        preview: item.adobeCssUrl ? {
          mode: 'authorized-kit',
          stylesheetUrl: item.adobeCssUrl
        } : null,
        downloadAllowed: false,
        download: {
          mode: 'external-only',
          url: item.externalUrl,
          proxyAllowed: false
        }
      }));
    }
  }

  // 2. Public read-only Typekit library metadata API (page 1 & 2, 100/page = zero paid cost)
  // Note: If ADOBE_TYPEKIT_TOKEN is set in env, pass X-Typekit-Token cleanly.
  const headers = {};
  if (process.env.ADOBE_TYPEKIT_TOKEN) {
    headers['X-Typekit-Token'] = process.env.ADOBE_TYPEKIT_TOKEN;
  }

  try {
    const pagesToFetch = [1, 2];
    const famIds = [];
    for (const p of pagesToFetch) {
      const lib = await fetchJson(`https://typekit.com/api/v1/json/libraries/full?page=${p}&per_page=50`, { headers });
      for (const fam of (lib.library?.families || [])) {
        if (fam.id) famIds.push(fam.id);
      }
    }

    // Fetch clean per-family metadata in small concurrent batches (cap at 50 entries to stay polite & fast)
    const sampleIds = famIds.slice(0, 50);
    for (let i = 0; i < sampleIds.length; i += 10) {
      const batch = sampleIds.slice(i, i + 10);
      const settled = await Promise.allSettled(
        batch.map(id => fetchJson(`https://typekit.com/api/v1/json/families/${id}`, { headers }))
      );
      for (const s of settled) {
        if (s.status !== 'fulfilled' || !s.value?.family) continue;
        const fam = s.value.family;
        const slug = (fam.slug || fam.name).toLowerCase();
        if (seenSlugs.has(slug)) continue;
        seenSlugs.add(slug);

        const webUrl = fam.web_link
          ? fam.web_link.replace(/^http:\/\//i, 'https://')
          : `https://fonts.adobe.com/fonts/${slug}`;

        const variations = Array.isArray(fam.variations) ? fam.variations : [];
        const weights = Array.from(new Set(
          variations.map(v => {
            const match = String(v.fvd || '').match(/(\d)$/);
            return match ? Number(match[1]) * 100 : 400;
          })
        )).sort((a, b) => a - b);

        results.push(createNormalizedFont({
          name: fam.name,
          slug,
          sourceId: 'adobe-fonts',
          sourceName: 'Adobe Fonts',
          foundry: fam.foundry?.name || 'Adobe Fonts',
          designers: [],
          category: fam.css_stack || 'Sans-Serif',
          description: fam.description || 'Licensed via Adobe Creative Cloud. Activation and web embedding require an active Adobe Fonts plan.',
          weights: weights.length ? weights : [400],
          hasItalic: variations.some(v => String(v.fvd || '').startsWith('i')),
          stylesCount: variations.length || 1,
          externalUrl: webUrl,
          license: resolveLicense('Adobe-CC'),
          previewAllowed: false, // Metadata-only without authorized kit
          downloadAllowed: false,
          download: {
            mode: 'external-only',
            url: webUrl,
            proxyAllowed: false
          },
          tags: ['adobe-fonts', 'creative-cloud']
        }));
      }
    }
  } catch (err) {
    console.warn('[adobe-fonts] Public Typekit metadata fetch warning:', err.message);
  }

  return results;
}

module.exports = {
  id: 'adobe-fonts',
  name: 'Adobe Fonts',
  tier: 'restricted-metadata',
  fetchCatalog
};
