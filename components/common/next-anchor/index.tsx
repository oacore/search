// NextAnchor (7.F.2, CS-AN-4): the <a> that next/link's legacyBehavior gave its
// child, without legacyBehavior. next/link's render function is called here
// (its hooks are this component's, in the same order on every render) for
// its ref (the viewport prefetch), its click, mouse-enter and touch-start
// handlers (client navigation with `shallow`, the hover prefetch), which call
// the caller's own handlers first; the element is the caller's <a>, with the
// caller's props in the caller's order. Its href is the caller's, as
// legacyBehavior left it, or with `passHref` next/link's resolved href (the
// trailing slash of next.config.js), as legacyBehavior passHref set it.
import React, { forwardRef } from 'react'
import NextLink from 'next/link'

const renderNextLink = (NextLink as any).render

const NextAnchor = forwardRef(
  ({ passHref = false, shallow, ...props }: any, ref) => {
    const link = renderNextLink(
      {
        href: props.href,
        shallow,
        onClick: props.onClick,
        onMouseEnter: props.onMouseEnter,
        onTouchStart: props.onTouchStart,
      },
      ref
    )
    const { className } = props
    return React.createElement('a', {
      ...props,
      // an object class name (a classNames instance) is a new object on each
      // render, as when next/link re-rendered its legacy child, so React sets
      // the class attribute again on each render of this element
      ...(className != null && typeof className === 'object'
        ? { className: { toString: () => String(className) } }
        : {}),
      ...(passHref ? { href: link.props.href } : {}),
      ref: link.props.ref,
      onClick: link.props.onClick,
      onMouseEnter: link.props.onMouseEnter,
      onTouchStart: link.props.onTouchStart,
    })
  }
)

NextAnchor.displayName = 'NextAnchor'

export default NextAnchor
