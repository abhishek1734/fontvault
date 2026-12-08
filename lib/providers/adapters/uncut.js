// Adapter 7: UNCUT
const { loadCuratedManifestEntries } = require('../utils');

module.exports = {
  id: 'uncut',
  name: 'UNCUT',
  tier: 'curated',
  fetchCatalog: async () => loadCuratedManifestEntries('uncut', 'UNCUT')
};
