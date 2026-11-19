// DU-05 Link and BaseLink on antd Typography.Link (7.2.DU-05), restyled to the
// design: @oacore/design src/elements/link/link.jsx (bbc35a0). antd's
// Typography.Link renders the element (its <a>, with antd's own prefix), its
// click and hover handling, style and ref. The design draws it: the element
// keeps no antd class token (antd's typography rules, scoped to its hash
// class, and the css-var class), so the design's global `a` rules are its
// only author styles, in every browser of .browserslistrc, as before, and the
// element is the design's <a> attribute for attribute (no class unless the
// caller sets one). The element is antd's, with these props as in the design:
// - BaseLink: the link attributes (href, target, download, ping, rel,
//   hrefLang, type, referrerPolicy, itemProp) only with an href, then the
//   caller's other props, in the design's order;
// - no rel unless the caller or `external` sets one (antd adds
//   rel="noopener noreferrer" to target="_blank");
// - the caller's children as they are (antd's measure wrapper is not used);
// - Link: `external` sets target="_blank" and rel="noopener noreferrer" and,
//   unless `icon` is false, adds the owned Icon #open-in-new with the
//   design's icon class (link.css beside this file).
// prop-types comes with @oacore/design; 7.F declares it when the package leaves
// eslint-disable-next-line import/no-extraneous-dependencies
import PropTypes from 'prop-types'
import React, { forwardRef } from 'react'
import AntLink from 'antd/es/typography/Link'

import Icon from 'components/common/icon'

// the package's CSS-module name (link.css)
const linkClassNames = {
  icon: 'link-icon-_QgXo',
}

// antd's Typography.Link down to its element: Link's render gives Base, Base's
// render gives its (disabled) resize observer, whose child gives the ellipsis
// tooltip (its children as they are without ellipsis), which holds antd's
// typography root, whose render gives the <a>. Called here, so that the
// element can take the design's attributes before React renders it (antd's
// hooks are this component's, in the same order on every render)
const splitRef = ({ ref, ...props }: any) => [props, ref]
const renderAntLink = (props: any, ref: any) => {
  const base = (AntLink as any).render(props, ref)
  const observer = base.type.render(...splitRef(base.props))
  const tooltip = observer.props.children(null)
  const typography = tooltip.type(tooltip.props)
  return typography.type.render(...splitRef(typography.props))
}

// the interactive defaults, explicit (80 §3): no ellipsis, copy, edit,
// shimmer, actions or decoration, not disabled, no type
const ANT_DEFAULTS = {
  ellipsis: false,
  copyable: false,
  editable: false,
  shimmer: false,
  actions: undefined,
  disabled: false,
  type: undefined,
  delete: false,
  mark: false,
  code: false,
  underline: false,
  strong: false,
  keyboard: false,
  italic: false,
}

/**
 * The BaseLink component reflects WHATWG <a> element specification,
 * i.e. removes extra attributes if there is no href passed.
 *
 * See more: https://html.spec.whatwg.org/multipage/text-level-semantics.html#the-a-element
 */
const BaseLink: any = forwardRef(
  (
    {
      children,
      href,
      target,
      download,
      ping,
      rel,
      hrefLang,
      type,
      referrerPolicy,
      itemProp,
      ...restProps
    }: any,
    ref
  ) => {
    const linkProps = {
      href,
      target,
      download,
      ping,
      rel,
      hrefLang,
      type,
      referrerPolicy,
      itemProp,
    }
    const props: any = { ...(href == null ? {} : linkProps), ...restProps }
    const antd = renderAntLink(
      {
        ...props,
        ...ANT_DEFAULTS,
        // antd's rel only where the design has one
        rel: props.rel ?? null,
        children,
      },
      ref
    ).props
    // the design's element: its props in the design's order, with antd's
    // click and hover handlers, style (the caller's, without antd's unset
    // custom properties) and ref; no antd class token
    const style = Object.fromEntries(
      Object.entries(antd.style || {}).filter(([, value]) => value != null)
    )
    const element: any = {
      ...props,
      onClick: antd.onClick,
      onMouseEnter: antd.onMouseEnter,
      onMouseLeave: antd.onMouseLeave,
    }
    if ('style' in props || Object.keys(style).length) element.style = style
    return (
      <a ref={antd.ref} {...element}>
        {children}
      </a>
    )
  }
)

BaseLink.displayName = 'BaseLink'

const Link: any = forwardRef(
  ({ children, external = false, icon = external, ...restProps }: any, ref) => {
    const ownProps: any = {}
    if (external) {
      ownProps.target = '_blank'
      ownProps.rel = 'noopener noreferrer'
    }
    return (
      <BaseLink ref={ref} {...ownProps} {...restProps}>
        {children}
        {external && icon && (
          <Icon
            className={linkClassNames.icon}
            src="#open-in-new"
            aria-hidden
          />
        )}
      </BaseLink>
    )
  }
)

Link.displayName = 'Link'

// the package's prop types, which give no defaults
/* eslint-disable react/require-default-props */
Link.propTypes = {
  href: PropTypes.string,
  external: PropTypes.bool,
  icon: PropTypes.bool,
}
/* eslint-enable react/require-default-props */

export { BaseLink, Link as StyledLink }
export default Link
