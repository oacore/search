// The search side of the site header. The header itself (logo, menus,
// navigation toggle) is core-ui's Header from @oacore/core-ui/site, shared
// with the about site and rendered by modules/layout/app-bar.tsx. What stays
// here is search's own search bar (DU-09, the DU-08 Select) and the static
// Header.useSearchBar that the pages call to configure it (pages/search,
// pages/works/[id], pages/outputs/[id], templates/data-providers).
import SearchBar, { useSearchBar } from './search-bar'

const Header = {
  SearchBar,
  useSearchBar,
}

export default Header
