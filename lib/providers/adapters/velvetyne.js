// =============================================================
//  Adapter 4: Velvetyne Type Foundry
//  Official GitHub Org (github.com/velvetyne) + Verified License Check
// =============================================================

const { syncGitHubFoundry } = require('../utils');

async function fetchCatalog() {
  return syncGitHubFoundry({
    sourceId: 'velvetyne',
    sourceName: 'Velvetyne',
    owner: 'velvetyne',
    ownerType: 'orgs',
    homepageBase: 'https://velvetyne.fr/',
    defaultFoundry: 'Velvetyne Type Foundry',
    defaultLicense: 'Unverified'
  });
}

module.exports = {
  id: 'velvetyne',
  name: 'Velvetyne',
  tier: 'git-repo',
  fetchCatalog
};
