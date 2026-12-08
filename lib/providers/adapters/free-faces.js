// Adapter 9: Free Faces
const { loadCuratedManifestEntries } = require('../utils');

module.exports = {
  id: 'free-faces',
  name: 'Free Faces',
  tier: 'curated',
  fetchCatalog: async () => loadCuratedManifestEntries('free-faces', 'Free Faces')
};
