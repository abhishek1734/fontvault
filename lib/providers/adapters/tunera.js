// Adapter 17: Tunera Type Foundry
const { loadCuratedManifestEntries } = require('../utils');

module.exports = {
  id: 'tunera',
  name: 'Tunera Type Foundry',
  tier: 'curated',
  fetchCatalog: async () => loadCuratedManifestEntries('tunera', 'Tunera Type Foundry')
};
