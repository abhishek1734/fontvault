// =============================================================
//  Adapter 5: Collletttivo
//  Official GitHub User (github.com/collletttivo) + Verified License Check
// =============================================================

const { syncGitHubFoundry } = require('../utils');

async function fetchCatalog() {
  return syncGitHubFoundry({
    sourceId: 'collletttivo',
    sourceName: 'Collletttivo',
    owner: 'collletttivo',
    ownerType: 'users',
    homepageBase: 'https://www.collletttivo.it/',
    defaultFoundry: 'Collletttivo',
    defaultLicense: 'Unverified'
  });
}

module.exports = {
  id: 'collletttivo',
  name: 'Collletttivo',
  tier: 'git-repo',
  fetchCatalog
};
