// DU-09 AppBar, ported from @oacore/design src/elements/app-bar/ (bbc35a0; no
// vendor/CHANGES.md row): AppBar with displayName and propTypes, then the
// Brand and Item statics, as the lib sets them. The frozen class names live in
// ./class-names.ts; ./index.css is imported by styles/global/index.css at the
// place of the package's file
import AppBar from './bar'
import Brand from './brand'
import Item from './item'

// the statics are set on the imported component, as the lib's index does
const appBar: any = AppBar
appBar.Brand = Brand
appBar.Item = Item

export default AppBar as typeof AppBar & {
  Brand: typeof Brand
  Item: typeof Item
}
export { Brand as AppBarBrand, Item as AppBarItem }
