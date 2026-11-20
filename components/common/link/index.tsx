// DU-05 Link and BaseLink on antd Typography (7.2.DU-05), restyled to the
// design: @oacore/design src/elements/link/link.jsx (bbc35a0). antd's
// Typography renders the element as Typography.Link does: its root with
// component "a" and the link class, antd's own prefix, its class names, style
// and ref. Typography.Link itself (Typography's Base) is not imported: it
// brings the ellipsis tooltip, the editable TextArea and the copy button,
// whose interactive props (ellipsis, copyable, editable) the design never
// has, and with them @rc-component/trigger and antd's tooltip into every route
// (T-007, +39 KB gzip on `/`); without them its element is the same root.
// The design draws it: antd's Typography rules are left out of the app CSS
// and the runtime injects none (styles/antd-extract/units.js, paths only),
// and the element does not keep antd's hash class, to which antd's global
// link rules (`a:where(.css-<hash>)`: colour, cursor, colour transition,
// focus outline, in the extract for the other units) are scoped; so no antd
// rule reaches the element and the design's `a` rules and the callers' rules
// are its author styles, in every browser of .browserslistrc, with or
// without cascade layers or :where(). The element carries antd's prefix
// and link class tokens, not its css-var classes, whose sheets would set
// antd's token custom properties on it (OD-28(c)(b): DU-05 in
// e2e/fixtures/replaced-units.json) and the design's props:
// - BaseLink: the link attributes (href, target, download, ping, rel,
//   hrefLang, type, referrerPolicy, itemProp) only with an href, then the
//   caller's other props, in the design's order;
// - no rel unless the caller or `external` sets one;
// - the caller's children as they are;
// - `linkAs`: the component that renders the <a> with these props, such as
//   NextAnchor (7.F.2, CS-AN-4);
// - the caller's class name after antd's; an object class name (a classNames
//   instance) stays an object, a new one on each render, so React sets the
//   class attribute again on each render as it does for the design's element;
// - Link: `external` sets target="_blank" and rel="noopener noreferrer" and,
//   unless `icon` is false, adds the owned Icon #open-in-new with the
//   design's icon class (link.css beside this file).
// The package's prop types are not kept: React 19 does not read them.
import React, { forwardRef } from 'react'
import Typography from 'antd/es/typography/Typography'
import useToken from 'antd/es/theme/useToken'

import Icon from 'components/common/icon'

// the package's CSS-module name (link.css)
const linkClassNames = {
  icon: 'link-icon-_QgXo',
}

// Typography's element: the <a> with antd's class names less its hash and
// css-var classes,
// its attributes in the design's order (`order`: the design's prop names, the
// class name at the caller's place; antd's class name and style otherwise
// last); when the caller's class name is an object, the class name is an
// object, a new one on each render
const Anchor = forwardRef(
  (
    {
      className,
      hashId,
      objectClass,
      order,
      linkAs: Tag = 'a',
      children,
      ...props
    }: any,
    ref
  ) => {
    const value = className
      .split(' ')
      .filter(
        (token: string) => token !== hashId && !token.startsWith('css-var')
      )
      .join(' ')
    const own: any = {
      ...props,
      className: objectClass ? { toString: () => value } : value,
    }
    const ordered = [...order, ...Object.keys(own)].reduce(
      (acc: any, key: string) =>
        key in own && !(key in acc) ? { ...acc, [key]: own[key] } : acc,
      {}
    )
    return (
      <Tag ref={ref} {...ordered}>
        {children}
      </Tag>
    )
  }
)

Anchor.displayName = 'Anchor'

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
      linkAs,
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
    const [, , hashId] = useToken()
    // the design's props, in its order
    const props = { ...(href == null ? {} : linkProps), ...restProps }
    const { className, ...antdProps } = props
    return (
      <Typography
        {...antdProps}
        ref={ref}
        // Typography.Link's root: component "a" and its link class
        component={Anchor}
        linkAs={linkAs}
        hashId={hashId}
        objectClass={className != null && typeof className === 'object'}
        order={Object.keys(props)}
        className={
          className == null
            ? 'ant-typography-link'
            : `ant-typography-link ${String(className)}`
        }
      >
        {children}
      </Typography>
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

export { BaseLink, Link as StyledLink }
export default Link
