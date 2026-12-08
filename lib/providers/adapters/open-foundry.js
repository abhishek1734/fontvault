// Adapter 8: Open Foundry
const { loadCuratedManifestEntries } = require('../utils');

module.exports = {
  id: 'open-foundry',
  name: 'Open Foundry',
  tier: 'curated',
  fetchCatalog: async () => loadCuratedManifestEntries('open-foundry', 'Open Foundry')
};
