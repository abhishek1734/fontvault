// =============================================================
//  FONTVAULT — scripts/test-providers.mjs
//  Verifies Catalog Integrity, Deduplication, API & License Gates
// =============================================================

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { LIBRARY_REGISTRY } = require('../lib/providers/schema');
const { deduplicateFonts } = require('../lib/providers/deduplicator');
const fontsHandler = require('../api/fonts.js');
const downloadHandler = require('../api/download.js');

async function callHandler(handler, query) {
  let statusCode = 200;
  let body = null;
  const headers = {};
  const res = {
    setHeader(k, v) { headers[k] = v; },
    status(c) { statusCode = c; return this; },
    json(obj) { body = obj; return this; },
    send(buf) { body = buf; return this; },
    end() { return this; }
  };
  await handler({ method: 'GET', query }, res);
  return { statusCode, headers, body };
}

async function runTests() {
  console.log('Running FontVault Multi-Source Test Suite...\n');

  // 1. Verify catalog-index.json & stats.json
  const catalogPath = path.resolve(process.cwd(), 'data', 'catalog-index.json');
  const statsPath = path.resolve(process.cwd(), 'data', 'stats.json');
  assert.ok(fs.existsSync(catalogPath), 'data/catalog-index.json missing');
  assert.ok(fs.existsSync(statsPath), 'data/stats.json missing');

  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  const stats = JSON.parse(fs.readFileSync(statsPath, 'utf8'));
  assert.ok(catalog.fonts.length > 2000, `Expected >2000 fonts, got ${catalog.fonts.length}`);

  // All 18 sources represented with >0 entries
  assert.equal(LIBRARY_REGISTRY.length, 18, 'Expected all 18 sources in LIBRARY_REGISTRY');
  for (const lib of LIBRARY_REGISTRY) {
    const count = stats.libraryCounts[lib.id] || 0;
    assert.ok(count > 0, `Source ${lib.id} has 0 fonts!`);
  }
  console.log(`✓ All 18 font libraries populated cleanly (${catalog.fonts.length} canonical fonts)`);

  // No duplicate canonicalIds
  const seenIds = new Set();
  for (const f of catalog.fonts) {
    assert.ok(!seenIds.has(f.canonicalId), `Duplicate canonicalId: ${f.canonicalId}`);
    seenIds.add(f.canonicalId);
  }
  console.log('✓ Zero duplicate canonicalIds across catalog');

  // Strict licensing gate checks in data
  const adobeRestricted = catalog.fonts.filter(f => f.primarySourceId === 'adobe-fonts');
  assert.ok(adobeRestricted.length > 0, 'Adobe Fonts entries missing');
  for (const f of adobeRestricted) {
    assert.equal(f.proxyAllowed, false, `Adobe font ${f.name} must never allow proxy!`);
    assert.equal(f.downloadAllowed, false, `Adobe font ${f.name} must never allow direct download!`);
    assert.equal(f.license.commercialUse, false, `Adobe font ${f.name} must not falsely claim commercial-free!`);
  }
  const unverifiedFonts = catalog.fonts.filter(f => f.license?.verificationStatus === 'unverified');
  for (const f of unverifiedFonts) {
    assert.equal(f.previewAllowed, false, `Unverified font ${f.name} must disable live preview`);
    assert.equal(f.proxyAllowed, false, `Unverified font ${f.name} must disable proxy`);
  }
  console.log('✓ Strict licensing & security gates enforced on restricted/unverified records');

  // 2. Verify /api/fonts endpoint filters & pagination
  const page1 = await callHandler(fontsHandler, { page: '1', limit: '24' });
  assert.equal(page1.statusCode, 200);
  assert.equal(page1.body.items.length, 24);
  assert.ok(page1.body.totalPages > 50);

  const varOnly = await callHandler(fontsHandler, { variable: 'true', limit: '10' });
  assert.equal(varOnly.statusCode, 200);
  assert.ok(varOnly.body.items.every(f => f.isVariable === true), 'Variable filter returned non-variable font');

  const commOnly = await callHandler(fontsHandler, { commercial: 'true', source: 'adobe-fonts' });
  assert.equal(commOnly.statusCode, 200);
  assert.equal(commOnly.body.total, 0, 'Adobe CC-only fonts must not appear under Commercial Free filter');

  const srcFilter = await callHandler(fontsHandler, { source: 'velvetyne', limit: '24' });
  assert.equal(srcFilter.statusCode, 200);
  assert.ok(srcFilter.body.items.length > 0, 'Velvetyne filter returned empty');

  const singleLookup = await callHandler(fontsHandler, { id: 'fraunces' });
  assert.equal(singleLookup.statusCode, 200);
  assert.equal(singleLookup.body.font.name, 'Fraunces');
  assert.ok(singleLookup.body.font.sources.length >= 2, 'Fraunces should retain multi-source deduplication provenance');
  console.log('✓ /api/fonts pagination, source/variable/commercial filters & deduplicated provenance verified');

  // 3. Verify /api/download rejects restricted & ITF-FFL fonts with 403
  const sampleAdobe = adobeRestricted[0];
  const adobeDl = await callHandler(downloadHandler, { id: sampleAdobe.canonicalId, family: sampleAdobe.name });
  assert.equal(adobeDl.statusCode, 403, `Expected 403 for Adobe font ${sampleAdobe.name}, got ${adobeDl.statusCode}`);

  const sampleItf = catalog.fonts.find(f => f.license?.spdx === 'ITF-FFL');
  if (sampleItf) {
    const itfDl = await callHandler(downloadHandler, { id: sampleItf.canonicalId, family: sampleItf.name });
    assert.equal(itfDl.statusCode, 403, `Expected 403 for non-redistributable ITF-FFL font ${sampleItf.name}`);
  }
  console.log('✓ /api/download server-side 403 restriction gate verified');
  console.log('\nALL TESTS PASSED!');
}

runTests().catch(err => {
  console.error('\nTEST FAILED:', err);
  process.exit(1);
});
