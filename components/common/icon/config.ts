// DU-02 config, ported from @oacore/design src/config.js (bbc35a0). The
// package replaces that file on installation with the values its postinstall
// generates from search's design.config.js (output.publicPath, R-022); these
// are the generated values, as node_modules/@oacore/design/lib/config.js holds
// them (T-006).
const config = {
  publicPath: '/static/search',
  iconsPublicPath: '/static/search/icons.svg',
}

export default config
