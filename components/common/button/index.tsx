// DU-03 Button on antd Button (7.2.DU-03), restyled to the design:
// @oacore/design src/elements/button/button.jsx (bbc35a0). antd's Button
// renders the control (its <button>, or its <a> for a link), with antd's own
// prefix, its click handling, disabled state and ref. The design draws it:
// the element carries the design's class names (button, the variant), styled
// by the frozen design CSS in styles/global/pending/elements/button/ (which
// stays while the vendored Modal renders the design Button), with the focus
// ring that never renders (Q-066), uppercase and letter-spacing.
// antd's own rules do not reach the element: they are scoped to antd's hash
// class (`:where(.css-<hash>)`), which the element does not keep, so the
// design CSS is the only author style, in every browser of .browserslistrc.
// The element is antd's, with these props as in the design:
// - the children as given (antd wraps a text child in a <span>);
// - no `type` unless the caller sets one (the design sets none, so the
//   control submits inside a form; antd's default is type="button");
// - a link (`href`, or `tag="a"` without one) is one <a>, with the caller's
//   tabIndex and aria-disabled only (antd adds tabindex="0" and
//   aria-disabled), and with `disabled` it keeps its href and onClick, as the
//   design's <a href disabled> does (antd's disabled link has neither);
// - `linkAs` (a link only): the component that renders that <a> with these
//   props, such as NextAnchor (7.F.2, CS-AN-4).
// antd's text variant has no Wave (wave off, as in the design); the design's
// variants are its class names.
// prop-types comes with @oacore/design; 7.F declares it when the package leaves
// eslint-disable-next-line import/no-extraneous-dependencies
import PropTypes from 'prop-types'
import React, { forwardRef } from 'react'
import AntButton from 'antd/es/button/Button'
import useToken from 'antd/es/theme/useToken'

import * as classNames from 'components/common/class-names/namespace'

// the package's CSS-module names (button.css)
const buttonClassNames = {
  focus: 'button-focus-2aHkR',
  disabled: 'button-disabled-UF4K5',
  active: 'button-active-2mAdF',
  button: 'button-button-3fr3r',
  text: 'button-text-2Jjil',
  outlined: 'button-outlined-3dJXM',
  contained: 'button-contained-pmIp-',
}

// antd's Button render function: called here, so that its element can take
// the design's attributes before React renders it (its hooks are this
// component's, in the same order on every render)
const renderAntButton = (AntButton as any).render

const Button = forwardRef(
  (
    {
      children,
      className,
      variant = 'text',
      href,
      tag = href ? 'a' : 'button',
      linkAs,
      ...restProps
    }: any,
    ref
  ) => {
    const [, , hashId] = useToken()
    const isLink = tag === 'a'
    const { type } = restProps
    const element = renderAntButton(
      {
        ...restProps,
        // the interactive defaults, explicit (80 §3): antd's text variant
        // (no Wave), no loading, no icon, no automatic space, default shape
        // and size, not a block, a ghost or danger
        color: 'default',
        variant: 'text',
        loading: false,
        icon: undefined,
        autoInsertSpace: false,
        shape: 'default',
        size: undefined,
        block: false,
        ghost: false,
        danger: false,
        type: undefined,
        htmlType: type,
        // a link is never disabled for antd (an explicit false also stops a
        // DisabledContext): the design's <a> keeps its href and calls onClick
        // with `disabled` set; the attribute comes with the caller's props
        disabled: isLink ? false : restProps.disabled,
        // antd renders an <a> for any href but undefined
        href: isLink ? (href ?? null) : undefined,
        className: classNames
          .use('button', variant)
          .from(buttonClassNames)
          .join(className)
          .toString(),
        children,
      },
      ref
    )
    const antd = element.props
    // the design's element: its props in the design's order (class name,
    // href, the caller's props), with antd's class names (less the hash and
    // css-var classes: their sheets would set antd's token custom properties
    // on the element),
    // click handler, disabled state, style and ref; the caller's children as
    // the design's element holds them (as arguments, an array of children
    // would be a keyed list). The class name is a classNames instance, as in
    // the design: a new object on every render, so React sets the class
    // attribute again on each render, as it does for the design's element
    // eslint-disable-next-line react/no-children-prop
    return React.createElement((isLink && linkAs) || element.type, {
      className: classNames.use(
        antd.className
          .split(' ')
          .filter(
            (token: string) => token !== hashId && !token.startsWith('css-var')
          )
          .join(' ')
      ),
      href: isLink ? (antd.href ?? undefined) : href,
      ...restProps,
      onClick: antd.onClick,
      style: antd.style,
      ...(isLink ? {} : { disabled: antd.disabled }),
      ref: antd.ref,
      children,
    })
  }
)

Button.displayName = 'Button'

// the package's prop types, which give no defaults
/* eslint-disable react/require-default-props */
Button.propTypes = {
  variant: PropTypes.oneOf(['text', 'outlined', 'contained']),
  href: PropTypes.string,
}
/* eslint-enable react/require-default-props */

export default Button
