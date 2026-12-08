// =============================================================
//  Adapter 16: Indestructible Type
//  Official GitHub Org (github.com/indestructible-type) + Verified License Check
// =============================================================

const { syncGitHubFoundry } = require('../utils');

async function fetchCatalog() {
  return syncGitHubFoundry({
    sourceId: 'indestructible-type',
    sourceName: 'Indestructible Type',
    owner: 'indestructible-type',
    ownerType: 'orgs',
    homepageBase: 'https://indestructibletype.com/',
    defaultFoundry: 'Indestructible Type',
    defaultLicense: 'Unverified'
  });
}

module.exports = {
  id: 'indestructible-type',
  name: 'Indestructible Type',
  tier: 'git-repo',
  fetchCatalog
};
