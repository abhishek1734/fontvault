// =============================================================
//  Adapter 15: Omnibus-Type
//  Official GitHub User (github.com/Omnibus-Type) + Verified License Check
// =============================================================

const { syncGitHubFoundry } = require('../utils');

async function fetchCatalog() {
  return syncGitHubFoundry({
    sourceId: 'omnibus-type',
    sourceName: 'Omnibus-Type',
    owner: 'Omnibus-Type',
    ownerType: 'users',
    homepageBase: 'https://www.omnibus-type.com/',
    defaultFoundry: 'Omnibus-Type',
    defaultLicense: 'Unverified'
  });
}

module.exports = {
  id: 'omnibus-type',
  name: 'Omnibus-Type',
  tier: 'git-repo',
  fetchCatalog
};
