// Adapter 18: Font Library
const { loadCuratedManifestEntries } = require('../utils');

module.exports = {
  id: 'font-library',
  name: 'Font Library',
  tier: 'curated',
  fetchCatalog: async () => loadCuratedManifestEntries('font-library', 'Font Library')
};
