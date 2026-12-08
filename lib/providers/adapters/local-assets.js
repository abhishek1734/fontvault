// Local Bundled Personal Specimens Adapter
const { loadCuratedManifestEntries } = require('../utils');

module.exports = {
  id: 'custom',
  name: 'Local Assets',
  tier: 'local',
  fetchCatalog: async () => loadCuratedManifestEntries('local-assets', 'Local Assets')
};
