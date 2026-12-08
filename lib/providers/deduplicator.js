// =============================================================
//  FONTVAULT — lib/providers/deduplicator.js
//  Cross-Source Family Deduplication Keeping All Source Provenance
// =============================================================

const { slugify } = require('./schema');

// Verified cross-library family aliases
const KNOWN_ALIASES = {
  'source-sans-pro': 'source-sans-3',
  'source-serif-pro': 'source-serif-4',
  'source-code-pro': 'source-code-pro',
  'jetbrains-mono': 'jetbrains-mono',
  'jet-brains-mono': 'jetbrains-mono',
  'bevientnam-pro': 'be-vietnam-pro',
  'be-vietnam-pro': 'be-vietnam-pro',
  'muli': 'mulish',
  'jost': 'jost',
  'besley': 'besley',
  'cooper': 'cooper'
};

// Preview source preference order (fastest verified CDN + variable support first)
const PREVIEW_PRIORITY = [
  'google-fonts',
  'fontsource',
  'bunny-fonts',
  'fontshare',
  'velvetyne',
  'collletttivo',
  'league-of-moveable-type',
  'omnibus-type',
  'indestructible-type',
  'tunera',
  'font-library',
  'use-and-modify',
  'uncut',
  'open-foundry',
  'fonts-arena',
  'font-squirrel',
  'free-faces',
  'adobe-fonts',
  'custom'
];

function normalizeFamilyKey(name) {
  let base = String(name || '')
    .replace(/\*+/g, '')
    .trim();
  const s = slugify(base);
  return KNOWN_ALIASES[s] || s;
}

function sourcePriorityIndex(sourceId) {
  const idx = PREVIEW_PRIORITY.indexOf(sourceId);
  return idx === -1 ? 999 : idx;
}

function isOpenEcosystemSource(sourceId) {
  return sourceId !== 'adobe-fonts' && sourceId !== 'custom';
}

/**
 * Checks whether an incoming entry represents the same font family as existing canonical entry.
 */
function canMergeEntries(existing, incoming) {
  // Never collapse restricted commercial Adobe cuts into open-source families unless same verified Adobe family slug
  const existingAdobeOnly = existing.primarySourceId === 'adobe-fonts';
  const incomingAdobeOnly = incoming.primarySourceId === 'adobe-fonts';
  if (existingAdobeOnly !== incomingAdobeOnly) {
    // Allow cross-referencing only when verified open-source origin matches Adobe foundry/Google distribution
    const matchingDesigner = existing.designers.some(d =>
      incoming.designers.some(d2 => d.toLowerCase() === d2.toLowerCase())
    );
    if (!matchingDesigner) return false;
  }

  // Open-source ecosystem fonts sharing identical normalized key merge cleanly
  if (isOpenEcosystemSource(existing.primarySourceId) && isOpenEcosystemSource(incoming.primarySourceId)) {
    return true;
  }
  return existingAdobeOnly && incomingAdobeOnly;
}

function deduplicateFonts(entries) {
  const byKey = new Map();
  const result = [];

  for (const entry of entries) {
    const key = normalizeFamilyKey(entry.name);
    if (!key) continue;

    const candidates = byKey.get(key) || [];
    const match = candidates.find(c => canMergeEntries(c, entry));

    if (!match) {
      const cloned = JSON.parse(JSON.stringify(entry));
      cloned.canonicalId = candidates.length === 0 ? key : `${key}-${slugify(entry.primarySourceId)}`;
      cloned.slug = cloned.canonicalId;
      candidates.push(cloned);
      byKey.set(key, candidates);
      result.push(cloned);
      continue;
    }

    // Merge incoming source(s) without losing provenance
    for (const src of entry.sources) {
      if (!match.sources.some(s => s.sourceId === src.sourceId && s.externalUrl === src.externalUrl)) {
        match.sources.push(src);
      }
    }

    // Upgrade metadata from higher-priority or richer source
    const incomingWinsPrimary = sourcePriorityIndex(entry.primarySourceId) < sourcePriorityIndex(match.primarySourceId);
    if (incomingWinsPrimary) {
      match.primarySourceId = entry.primarySourceId;
    }

    if (!match.description && entry.description) match.description = entry.description;
    if ((!match.designers || match.designers.length === 0) && entry.designers?.length) {
      match.designers = entry.designers;
    }
    if ((match.foundry === match.sources[0]?.sourceName || !match.foundry) && entry.foundry) {
      match.foundry = entry.foundry;
    }
    if (entry.popularity > match.popularity) match.popularity = entry.popularity;
    if (entry.isVariable && !match.isVariable) match.isVariable = true;
    if (entry.axes?.length > (match.axes?.length || 0)) match.axes = entry.axes;
    if (entry.weights?.length > (match.weights?.length || 0)) {
      const wSet = new Set([...(match.weights || []), ...entry.weights]);
      match.weights = Array.from(wSet).sort((a, b) => a - b);
    }
    if (entry.hasItalic) match.hasItalic = true;
    match.stylesCount = Math.max(match.stylesCount || 1, entry.stylesCount || 1, match.weights.length);
    if (entry.subsets?.length) {
      match.subsets = Array.from(new Set([...(match.subsets || []), ...entry.subsets]));
    }
    if (entry.languages?.length) {
      match.languages = Array.from(new Set([...(match.languages || []), ...entry.languages]));
    }
    if (entry.tags?.length) {
      match.tags = Array.from(new Set([...(match.tags || []), ...entry.tags]));
    }

    // Prefer verified SPDX license over unverified/proprietary when an open mirror exists
    if (match.license.verificationStatus !== 'verified' && entry.license.verificationStatus === 'verified') {
      match.license = entry.license;
      match.availability = entry.availability;
    } else if (
      match.license.spdx === 'ITF-FFL' &&
      entry.license.spdx === 'OFL-1.1'
    ) {
      match.license = entry.license;
      match.availability = entry.availability;
    }

    // Select best verified preview source
    const previewCandidates = match.sources.filter(s => s.previewAllowed && s.preview);
    if (previewCandidates.length > 0) {
      previewCandidates.sort((a, b) => sourcePriorityIndex(a.sourceId) - sourcePriorityIndex(b.sourceId));
      match.defaultPreviewSourceId = previewCandidates[0].sourceId;
      match.previewAllowed = true;
    }

    match.downloadAllowed = match.sources.some(s => s.downloadAllowed);
    match.proxyAllowed = match.sources.some(s => s.proxyAllowed);
  }

  // Sort deterministically: higher popularity first, then verified previewable, then A-Z
  result.sort((a, b) => {
    const pDiff = (b.popularity || 0) - (a.popularity || 0);
    if (pDiff !== 0) return pDiff;
    if (a.previewAllowed !== b.previewAllowed) return a.previewAllowed ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  return result;
}

module.exports = {
  normalizeFamilyKey,
  deduplicateFonts
};
