// =============================================================
//  FONTVAULT — lib/providers/index.js
//  Registry of All 18 Font Library Adapters + Local Assets
// =============================================================

const adapters = [
  require('./adapters/google-fonts'),
  require('./adapters/fontshare'),
  require('./adapters/adobe-fonts'),
  require('./adapters/velvetyne'),
  require('./adapters/collletttivo'),
  require('./adapters/league-of-moveable-type'),
  require('./adapters/uncut'),
  require('./adapters/open-foundry'),
  require('./adapters/free-faces'),
  require('./adapters/font-squirrel'),
  require('./adapters/fonts-arena'),
  require('./adapters/fontsource'),
  require('./adapters/bunny-fonts'),
  require('./adapters/use-and-modify'),
  require('./adapters/omnibus-type'),
  require('./adapters/indestructible-type'),
  require('./adapters/tunera'),
  require('./adapters/font-library'),
  require('./adapters/local-assets')
];

module.exports = {
  adapters,
  getAdapterById: id => adapters.find(a => a.id === id)
};
