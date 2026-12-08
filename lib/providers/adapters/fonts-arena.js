// Adapter 11: Fonts Arena
const { loadCuratedManifestEntries } = require('../utils');

module.exports = {
  id: 'fonts-arena',
  name: 'Fonts Arena',
  tier: 'curated',
  fetchCatalog: async () => loadCuratedManifestEntries('fonts-arena', 'Fonts Arena')
};
