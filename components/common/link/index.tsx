// DU-05 Link and BaseLink on antd Typography (7.2.DU-05), restyled to the
// design: @oacore/design src/elements/link/link.jsx (bbc35a0). antd's
// Typography renders the element as Typography.Link does (its root with
// component "a" and the link class, antd's own prefix), with its style and
// ref. Typography.Link itself (Typography's Base) is not imported: it brings
// the ellipsis tooltip, the editable TextArea and the copy button, whose
// interactive props (ellipsis, copyable, editable) the design never has, and
// with them @rc-component/trigger and antd's tooltip into every route
// (T-007, +39 KB gzip on `/`); without them its element is the same root.
// The design draws it: the element keeps no antd class token (antd's
// typography rules, scoped to its hash class, the css-var class and the
// prefix classes), so the design's global `a` rules are its only author
// styles, in every browser of .browserslistrc, as before, and the element is
// the design's <a> attribute for attribute (no class unless the caller sets
// one). The element is antd's, with these props as in the design:
// - BaseLink: the link attributes (href, target, download, ping, rel,
//   hrefLang, type, referrerPolicy, itemProp) only with an href, then the
//   caller's other props, in the design's order;
// - no rel unless the caller or `external` sets one;
// - the caller's children as they are;
// - Link: `external` sets target="_blank" and rel="noopener noreferrer" and,
//   unless `icon` is false, adds the owned Icon #open-in-new with the
//   design's icon class (link.css beside this file).
// The package's prop types are not kept: React 19 does not read them.
import React, { forwardRef } from 'react'
import Typography from 'antd/es/typography/Typography'

import Icon from 'components/common/icon'

// the package's CSS-module name (link.css)
const linkClassNames = {
  icon: 'link-icon-_QgXo',
}

// antd's Typography down to its element: its render gives its root
// (InternalTypography), whose render gives the <a>. Called here, so that the
// element can take the design's attributes before React renders it (antd's
// hooks are this component's, in the same order on every render)
const splitRef = ({ ref, ...props }: any) => [props, ref]
const renderAntLink = (props: any, ref: any) => {
  const root = (Typography as any).render(props, ref)
  return root.type.render(...splitRef(root.props))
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
    // Typography.Link's root: component "a", its link class, the caller's
    // style
    const antd = renderAntLink(
      {
        component: 'a',
        className: 'ant-typography-link',
        style: props.style,
        children,
      },
      ref
    ).props
    // the design's element: its props in the design's order, with antd's
    // style (the caller's) and ref; no antd class token
    const element: any = { ...props }
    if ('style' in props) element.style = antd.style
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

export { BaseLink, Link as StyledLink }
export default Link
