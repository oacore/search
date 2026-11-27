// The antd elements whose styles ship in the app CSS (7.0 record §10 item 4;
// scripts/antd-extract.mjs). Each antd unit of 7.2 adds the elements it
// renders, so that the cssinjs runtime finds their styles in the CSS file and
// injects none of its own (styles/global/antd/extract.css, first paint and the
// old browsers of .browserslistrc). `h(module, props, ...children)` renders
// `antd/lib/<module>`'s default export.
// DU-21 ProgressSpinner: Spin (its root and indicator rules; the owned SVG
// indicator draws with the design CSS)
// DU-13 DataProviderLogo: Avatar (its root and image rules; the box and the
// image draw with the design CSS)
// DU-03 Button: Button, text variant, paths only (its rules are scoped to
// antd's hash class, which the unit's element does not keep, so none can
// match; the design CSS draws it): the runtime injects none of its rules and
// the CSS holds none
// DU-05 Link and BaseLink: Typography with component "a" (Typography.Link's
// root), paths only: the runtime injects none of its rules and the CSS holds
// none, so the element keeps antd's class tokens and no antd rule reaches it
// (antd's link colours, transition, focus outline and word-break would
// outrank the design's `a` rules and the callers' rules); the design's `a`
// rules draw it
// DU-11 Popover: Popover, paths only: the runtime injects none of its rules
// and the CSS holds none; its root, container and content are display:
// contents wrappers around the design Card, which the design CSS draws
// DU-06 Modal: Modal, paths only: the runtime injects none of its rules and
// the CSS holds none; its root, wrapper, panel, container and body are
// display: contents wrappers around the design's dialog, which the design CSS
// draws
// DU-07 Form, TextField and Form.Control: Form and Input, paths only: the
// runtime injects none of their rules and the CSS holds none; the form and
// the control keep antd's class tokens but not its hash class, and the
// design CSS draws them
// DU-15 Fieldset: Radio.Group, button option type, solid, paths only: the
// runtime injects none of its rules and the CSS holds none; the boxes keep
// antd's group tokens but not its hash or css-var classes, and the design CSS
// draws them
// Site chrome (@oacore/core-ui/site, shared with the about site): the cookie
// bar's two buttons are antd Buttons of the default type, which wrap the
// control in antd's Wave; Button and Wave paths only, so the runtime injects
// neither (the Wave is off, styles/antd-theme.ts searchWave) and core-ui's
// module CSS draws the buttons
module.exports = (h) => [
  h('spin', { key: 'du-21' }),
  h('avatar', { key: 'du-13' }),
  h('button', {
    key: 'du-03',
    color: 'default',
    variant: 'text',
    pathOnly: true,
  }),
  h('typography', {
    key: 'du-05',
    component: 'a',
    className: 'ant-typography-link',
    pathOnly: true,
  }),
  h('popover', { key: 'du-11', content: 'x', pathOnly: true }, 'x'),
  h(
    'modal',
    {
      key: 'du-06',
      open: true,
      getContainer: false,
      closable: false,
      footer: null,
      mask: { enabled: false },
      pathOnly: true,
    },
    'x'
  ),
  h('form', { key: 'du-07', component: false, pathOnly: true }, 'x'),
  h('input', { key: 'du-07-input', pathOnly: true }),
  h('radio/group', {
    key: 'du-15',
    optionType: 'button',
    buttonStyle: 'solid',
    pathOnly: true,
  }),
  h('button', { key: 'site-cookies', pathOnly: true }, 'x'),
]
