// Adapter 14: Use & Modify
const { loadCuratedManifestEntries } = require('../utils');

module.exports = {
  id: 'use-and-modify',
  name: 'Use & Modify',
  tier: 'curated',
  fetchCatalog: async () => loadCuratedManifestEntries('use-and-modify', 'Use & Modify')
};
