// OD-28(c)(b) (80 §0 item 2, 40 §8): the design units replaced by antd, with the root element and the portal
// containers of each (antd `getPopupContainer` set to a marked per-unit container). Inside a listed root or
// portal, T-605, T-728, C4 (scripts/corpus.mjs, through the same readers) and T-417 compare elements by tag,
// order and behavioural attributes only: wrapper elements, nesting, class tokens, `style` and `data-*` may
// change; behavioural attributes, roles (tags), text and order may not. A 7.2 step adds its unit:
//   { "du": "DU-06", "root": "<CSS selector of the unit root>", "portals": ["<CSS selector>"] }
// With `"self": true` the root selector matches the unit's own element in both trees (the design element and
// antd's root, whose tags may differ), not a container: the element is inside the unit with what it holds, its
// siblings and parent are not (T-805 keys it under its parent, T-803 counts it among the unit's elements; T-605
// and T-728 open the unit at the boundary as for every root). DU-21 is scoped to its two app consumers, the
// loading box of modules/filters/loading-block.tsx and (since 7.2.DU-07) the TextField's progress addon, so
// another parent of a ProgressSpinner is not matched. DU-13 (DataProviderLogo on Avatar) is a container entry:
// the root is the design's logo box (one of its four size classes), the same element in both trees; below it
// the Avatar root is a display: contents wrapper. T-417 applies the same rule below a DU-13 root that another
// unit renders (SearchResult). DU-03 (Button on antd Button) is a self entry on the design's button class, which
// the design element and antd's element both carry (every Button of the app and its ports): the element is the
// unit with what it holds. Since 7.2.DU-06 the Modal's close button (`modal-close-button`) is the DU-03 unit too.
// DU-05 (Link and BaseLink on antd Typography) is a self entry: antd's element carries `ant-typography-link`;
// the design's <a> has no class of its own, so the design side is every classless <a> (but Leaflet's attribution links) plus the app classes the
// callers pass to a Link (the Cookies and Footer ports, SearchResult's repository link, authors-box,
// data-providers result card, output card-dropdown and update links, the search logos). An <a> matched by the
// design side is the same element with the same classes in both trees, so it opens the unit in both.
// With `"selfOnly": true` the root selector matches the unit's own element, which is the same element in both
// trees but for antd's class tokens (`ant-`, `css-var-`): only those tokens of that one element are left out.
// The entry opens no unit: no wrapper rule, no unit keys, and the element's other attributes, its descendants,
// their nesting, classes, style and data-* are compared in full (T-417, T-602, T-605, T-728, T-803, T-805).
// DU-04 (Card on antd Card.Grid) is a selfOnly entry on the design's card class, which the design element and
// antd's element both carry (every Card of the app and its ports; the statics stay the design's elements): the
// unit renders the caller's element with one more class token, `ant-card-grid`, and no wrapper. The Popover's
// card (`popover-content`) is the DU-04 unit since 7.2.DU-11, the Fieldset's cards (`fieldset-box-item`) since
// 7.2.DU-15.
// DU-11 (Popover on antd Popover) is a container entry, as DU-13 is: the root is the popover root
// `[data-tippy-root]`, the design's own <div> in both trees, compared in full (attributes and inline style);
// below it antd's root, container and content are display: contents wrappers around the card. The reference
// is the design's element, compared in full.
// DU-06 (Modal on antd Modal) is a container entry: the root is the overlay root `.modal-overlay-root-HYDcG`, the
// design's own <div> in both trees (in the persistent #modal-root, which stays outside the unit), compared in
// full; below it the focus lock, the overlay and the dialog are the design's elements and antd's root, wrapper,
// panel, container and body are display: contents wrappers between the overlay and the dialog. The unit leaves
// no rc-portal default container in <body> (no `rcPortalDefault`).
// DU-07 (Form, TextField and Form's statics on antd Form and Input) has two selfOnly entries, as DU-04: the
// control `.styles-control-12Pze` (antd's Input element with the design's attributes: the same element in both
// trees but for antd's `ant-` tokens) and the form element (antd's `ant-form`; on the design side the app's two
// design forms, update link and report, and the harness form). The group, label, addons, helper and status
// icons are the design's elements and are compared in full, as are the Select port's and the copyable input's
// groups; the progress addon's spinner is the DU-21 unit (its self entry above).
// DU-15 (Fieldset on antd Radio.Group) is a selfOnly entry on the boxes' <div> `.fieldset-boxes-3_sDQ`, which
// carries antd's group tokens (`ant-radio-group`, `ant-radio-group-solid`); the fieldset, its legend and the
// descriptions are the design's elements, compared in full, and the boxes are DU-04 cards (its entry above).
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
