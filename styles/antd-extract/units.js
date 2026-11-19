// The antd elements whose styles ship in the app CSS (7.0 record §10 item 4;
// scripts/antd-extract.mjs). Each antd unit of 7.2 adds the elements it
// renders, so that the cssinjs runtime finds their styles in the CSS file and
// injects none of its own (styles/global/antd/extract.css, first paint and the
// old browsers of .browserslistrc). `h(module, props, ...children)` renders
// `antd/lib/<module>`'s default export. The list is empty until the first unit.
module.exports = () => []
