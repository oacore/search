// OD-28(c)(b) (80 §0 item 2, 40 §8): the design units replaced by antd, with the root element and the portal
// containers of each (antd `getPopupContainer` set to a marked per-unit container). Inside a listed root or
// portal, T-605, T-728, C4 (scripts/corpus.mjs, through the same readers) and T-417 compare elements by tag,
// order and behavioural attributes only: wrapper elements, nesting, class tokens, `style` and `data-*` may
// change; behavioural attributes, roles (tags), text and order may not. A 7.2 step adds its unit:
//   { "du": "DU-06", "root": "<CSS selector of the unit root>", "portals": ["<CSS selector>"] }
// plus `"rcPortalDefault": true` where the unit leaves @rc-component/portal's unused default container (an
// empty, attribute-less <div> appended to <body>, also with getContainer={false}) in the page: T-805 then
// leaves such <body> children out. The T-805 (c1, c3, c5) and T-803 normalisers read the same entries
// (40 §1 Styles row, §8).
// Empty until the first unit is replaced. The list lives in replaced-units.json so that Jest (T-417) reads
// the same entries.
import fs from 'node:fs'

export const REPLACED_UNITS = JSON.parse(
  fs.readFileSync(new URL('./replaced-units.json', import.meta.url), 'utf8')
).units
