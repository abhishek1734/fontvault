// =============================================================
//  Adapter 6: The League of Moveable Type
//  Official GitHub Org (github.com/theleagueof) + Verified License Check
// =============================================================

const { syncGitHubFoundry } = require('../utils');

async function fetchCatalog() {
  return syncGitHubFoundry({
    sourceId: 'league-of-moveable-type',
    sourceName: 'The League of Moveable Type',
    owner: 'theleagueof',
    ownerType: 'orgs',
    homepageBase: 'https://www.theleagueofmoveabletype.com/',
    defaultFoundry: 'The League of Moveable Type',
    defaultLicense: 'Unverified'
  });
}

module.exports = {
  id: 'league-of-moveable-type',
  name: 'The League of Moveable Type',
  tier: 'git-repo',
  fetchCatalog
};
