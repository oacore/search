// DU-10, ported from @oacore/design src/modules/header/context/ (bbc35a0; no
// vendor/CHANGES.md row): the header slice of the design context
export { default as headerReducer } from './reducer'
export { default as HEADER_ACTIONS } from './actions'

export const headerInitialState = {
  searchBar: null,
}
