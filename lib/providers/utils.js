// =============================================================
//  FONTVAULT — lib/providers/utils.js
//  Shared HTTP, jsDelivr Git Repo Scanner & Curated Helpers
// =============================================================

const fs = require('fs');
const path = require('path');
const { createNormalizedFont, resolveLicense } = require('./schema');

async function fetchJson(url, options = {}) {
  const timeoutMs = options.timeoutMs || 20000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'User-Agent': 'FontVault-Aggregator/2.0 (zero-cost-open-source)',
        'Accept': 'application/json',
        ...(options.headers || {})
      }
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for ${url}`);
    }
    const text = await res.text();
    return JSON.parse(text);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Recursively flattens jsDelivr GitHub/npm package file listing into file paths.
 */
function flattenJsDelivrTree(nodes, prefix = '') {
  const out = [];
  if (!Array.isArray(nodes)) return out;
  for (const node of nodes) {
    const p = prefix ? `${prefix}/${node.name}` : node.name;
    if (node.type === 'file') {
      out.push({ path: p, size: node.size || 0 });
    } else if (node.type === 'directory' && Array.isArray(node.files)) {
      out.push(...flattenJsDelivrTree(node.files, p));
    }
  }
  return out;
}

/**
 * Finds best webfont asset paths (.woff2 preferred over .ttf/.otf) inside a repo tree.
 */
function pickFontAssetsFromFiles(files) {
  const fontFiles = files.filter(f => /\.(woff2|ttf|otf)$/i.test(f.path));
  const woff2 = fontFiles.filter(f => f.path.toLowerCase().endsWith('.woff2'));
  const ttf = fontFiles.filter(f => f.path.toLowerCase().endsWith('.ttf'));
  const otf = fontFiles.filter(f => f.path.toLowerCase().endsWith('.otf'));
  const preferred = woff2.length > 0 ? woff2 : (ttf.length > 0 ? ttf : otf);
  const regular = preferred.find(f => /regular|400|-rg|normal/i.test(f.path) && !/italic/i.test(f.path))
    || preferred.find(f => !/italic/i.test(f.path))
    || preferred[0]
    || null;
  const hasVariable = fontFiles.some(f => /\[.*\]|variable|\bvar\b|vf\./i.test(f.path));
  const hasLicenseFile = files.some(f => /(^|\/)(ofl\.txt|license(\.txt|\.md)?|copying)$/i.test(f.path));
  return {
    preferred,
    regular,
    totalFontFiles: fontFiles.length,
    hasVariable,
    hasLicenseFile
  };
}

function prettifyRepoName(repoName) {
  return String(repoName || '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase())
    .trim();
}

const NON_FONT_REPOS = new Set([
  '.github', 'website', 'docs', 'tools', 'font-template', 'vtf-template',
  'collletttivo.github.io', 'indestructible-type.github.io', 'theleagueof.github.io',
  'scripts', 'awesome-fonts', 'blog', 'specimen', 'specimens'
]);

/**
 * Shared zero-cost fetcher for open-source font foundries hosted on GitHub.
 */
async function syncGitHubFoundry({
  sourceId,
  sourceName,
  owner,
  ownerType = 'orgs',
  homepageBase,
  defaultFoundry,
  defaultLicense = 'Unverified',
  curatedOverrides = {}
}) {
  const headers = {};
  if (process.env.GITHUB_TOKEN) {
    headers['Authorization'] = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const endpoint = `https://api.github.com/${ownerType}/${owner}/repos?per_page=100&type=public`;
  let repos = [];
  try {
    repos = await fetchJson(endpoint, { headers });
  } catch (err) {
    console.warn(`[${sourceId}] GitHub fetch failed (${err.message}); using curated fallback if available.`);
    return loadCuratedManifestEntries(sourceId, sourceName);
  }

  const results = [];
  const candidateRepos = repos.filter(r =>
    !r.fork &&
    !r.archived &&
    !NON_FONT_REPOS.has(r.name.toLowerCase()) &&
    !r.name.toLowerCase().includes('github.io')
  );

  // Batch jsDelivr tree lookups in chunks of 6 to avoid throttling
  for (let i = 0; i < candidateRepos.length; i += 6) {
    const batch = candidateRepos.slice(i, i + 6);
    const settled = await Promise.allSettled(batch.map(async repo => {
      const override = curatedOverrides[repo.name.toLowerCase()] || {};
      const branch = repo.default_branch || 'main';
      let treeFiles = [];
      try {
        const treeRes = await fetchJson(`https://data.jsdelivr.com/v1/packages/gh/${owner}/${repo.name}@${branch}`);
        treeFiles = flattenJsDelivrTree(treeRes.files || []);
      } catch (_) {
        // Repo might have >1000 files or non-standard branch; skip asset probe cleanly
      }

      const assets = pickFontAssetsFromFiles(treeFiles);
      if (assets.totalFontFiles === 0 && !override.name) {
        return null; // Skip utility repos that don't actually contain font binaries
      }

      let rawSpdx = override.license || (repo.license && repo.license.spdx_id && repo.license.spdx_id !== 'NOASSERTION' ? repo.license.spdx_id : null);
      if (!rawSpdx && assets.hasLicenseFile) {
        const licFile = treeFiles.find(f => /(^|\/)(ofl\.txt|license(\.txt|\.md)?|copying)$/i.test(f.path));
        if (licFile) {
          try {
            const licRes = await fetch(`https://cdn.jsdelivr.net/gh/${owner}/${repo.name}@${branch}/${encodeURI(licFile.path)}`);
            if (licRes.ok) {
              const licText = (await licRes.text()).slice(0, 2000).toLowerCase();
              if (licText.includes('sil open font license')) rawSpdx = 'OFL-1.1';
              else if (licText.includes('apache license')) rawSpdx = 'Apache-2.0';
              else if (licText.includes('mit license')) rawSpdx = 'MIT';
              else if (licText.includes('gnu general public license')) rawSpdx = 'GPL-with-FE';
            }
          } catch (_) { /* Keep Unverified if unreadable */ }
        }
      }
      const license = resolveLicense(rawSpdx || defaultLicense);
      const isVerified = license.verificationStatus === 'verified';

      const regularCdnUrl = assets.regular
        ? `https://cdn.jsdelivr.net/gh/${owner}/${repo.name}@${branch}/${encodeURI(assets.regular.path)}`
        : null;

      const format = assets.regular
        ? (assets.regular.path.endsWith('.woff2') ? 'woff2' : (assets.regular.path.endsWith('.ttf') ? 'truetype' : 'opentype'))
        : 'woff2';

      const displayName = override.name || prettifyRepoName(repo.name);

      return createNormalizedFont({
        name: displayName,
        slug: repo.name.toLowerCase(),
        sourceId,
        sourceName,
        foundry: override.foundry || defaultFoundry || sourceName,
        designers: override.designers || [],
        category: override.category || inferCategoryFromText(`${repo.name} ${repo.description || ''}`),
        description: override.description || repo.description || '',
        externalUrl: override.externalUrl || (homepageBase ? `${homepageBase}` : repo.html_url),
        license,
        isVariable: Boolean(override.isVariable || assets.hasVariable),
        weights: override.weights || [400],
        popularity: Math.min(500, repo.stargazers_count || 0),
        previewAllowed: Boolean(isVerified && regularCdnUrl),
        preview: regularCdnUrl ? {
          mode: 'fontface-cdn',
          fontFamily: displayName,
          url: regularCdnUrl,
          format
        } : null,
        downloadAllowed: isVerified,
        download: {
          mode: 'external-link',
          url: repo.html_url + '/releases',
          proxyAllowed: false
        },
        tags: [sourceId, ...(repo.topics || []).slice(0, 5)]
      });
    }));

    for (const item of settled) {
      if (item.status === 'fulfilled' && item.value) {
        results.push(item.value);
      }
    }
  }

  return results;
}

function inferCategoryFromText(text) {
  const s = String(text || '').toLowerCase();
  if (s.includes('mono') || s.includes('code')) return 'Monospace';
  if (s.includes('script') || s.includes('hand') || s.includes('cursive') || s.includes('callig')) return 'Script';
  if (s.includes('sans')) return 'Sans-Serif';
  if (s.includes('serif') || s.includes('didone') || s.includes('garamond') || s.includes('bodoni')) return 'Serif';
  if (s.includes('display') || s.includes('blackletter') || s.includes('stencil') || s.includes('poster')) return 'Display';
  return 'Display';
}

function loadCuratedManifestEntries(sourceId, sourceName) {
  const filePath = path.join(__dirname, 'curated', `${sourceId}.json`);
  if (!fs.existsSync(filePath)) return [];
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const list = Array.isArray(raw) ? raw : (raw.fonts || []);
  return list.map(item => {
    const license = resolveLicense(item.license);
    const hasVerifiedPreview = Boolean(item.preview && item.previewAllowed === true && license.verificationStatus === 'verified');
    return createNormalizedFont({
      ...item,
      sourceId,
      sourceName,
      license,
      previewAllowed: hasVerifiedPreview,
      downloadAllowed: item.downloadAllowed !== undefined ? item.downloadAllowed : (license.verificationStatus === 'verified'),
      download: item.download || {
        mode: 'external-link',
        url: item.externalUrl || '',
        proxyAllowed: false
      }
    });
  });
}

module.exports = {
  fetchJson,
  flattenJsDelivrTree,
  pickFontAssetsFromFiles,
  prettifyRepoName,
  syncGitHubFoundry,
  inferCategoryFromText,
  loadCuratedManifestEntries
};
