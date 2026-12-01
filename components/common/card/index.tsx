// DU-04 Card and its statics on antd Card (7.2.DU-04), restyled to the
// design: @oacore/design src/elements/card/card.jsx (bbc35a0). antd's
// Card.Grid (`antd/es/card/CardGrid`, antd's own prefix) renders the card's
// element: its render function is called here, as the DU-03 Button calls
// antd's Button, so that the element takes the caller's `tag` (antd renders a
// fixed <div>) with antd's class names. antd's Card itself is not imported:
// it imports Tabs and Skeleton statically (with them @rc-component/tabs,
// @rc-component/dropdown and @rc-component/trigger into every route, against
// T-007), and its root is a fixed <div> too. A <div> wrapper inside or around
// the design's element would not do either: browsers of .browserslistrc
// without `display: contents` (bb 7, bb 10, ie_mob 10 and 11) would draw it as
// a box in the callers' flex cards (the licence card), a wrapper around it
// would change the callers' :first-child and :last-child rules, and inside a
// `tag="a"` card the HTML parser would split the card around a <div> when it
// meets the nested anchors (Q-072).
// The design draws it: Card.Grid injects no style of its own and the element
// keeps only antd's `ant-card-grid` class token, which no rule of the app CSS
// matches (antd's Card rules are not extracted), so the frozen design CSS
// (styles/global/pending/elements/card, which stays while the vendored
// Popover and Fieldset render the design Card) and the callers' rules are its
// author styles, in every browser of .browserslistrc.
// The element keeps the design's props:
// - the caller's tag (a string or a component), `div` by default;
// - the class name first, then the caller's props in their order, ref
//   included (a prop in React 19), then the children;
// - the class name is a classNames instance, as in the design: a new object
//   on each render, so React sets the class attribute again on each render
//   as it does for the design's element (T-728);
// - hoverable is false, explicit (Card.Grid's default is true): no hover
//   class.
// The statics (Title, Description, Footer) are the design's elements, owned:
// antd has no counterpart that renders them (Card.Meta's title and
// description sit in its own boxes).
// The package's prop types are not kept: React 19 does not read them.
import React from 'react'
import CardGrid from 'antd/es/card/CardGrid'

import * as classNames from 'components/common/class-names/namespace'

// the package's CSS-module names (card.css)
const cardClassNames: any = {
  container: 'card-container-11P0y',
  title: 'card-title-2rvi9',
  description: 'card-description-3Qppz',
  footer: 'card-footer-1UaTv',
  elevated: 'card-elevated-1Clhn',
  outlined: 'card-outlined-1ScI1',
  pure: 'card-pure-2hyas',
}

// antd's Card.Grid render function: called here, so that its element can take
// the caller's tag before React renders it (its hooks are this component's,
// in the same order on every render)
const renderAntCardGrid = (CardGrid as any).render

const Card: any = ({
  children,
  className,
  variant = 'elevated',
  tag: Tag = 'div',
  ...restProps
}: any) => {
  // the caller's ref goes to the element (below), not to antd's handle
  const gridProps = { ...restProps }
  delete gridProps.ref
  const element = renderAntCardGrid(
    {
      ...gridProps,
      className: classNames
        .use(cardClassNames.container, cardClassNames[variant])
        .join(className)
        .toString(),
      // the interactive default, explicit (80 §3)
      hoverable: false,
    },
    null
  )
  return (
    <Tag className={classNames.use(element.props.className)} {...restProps}>
      {children}
    </Tag>
  )
}

Card.displayName = 'Card'

const Title = ({ children, className, tag: Tag = 'h1', ...restProps }: any) => (
  <Tag
    className={classNames.use(cardClassNames.title).join(className)}
    {...restProps}
  >
    {children}
  </Tag>
)

Title.displayName = 'Title'

const Description = ({
  children,
  className,
  tag: Tag = 'p',
  ...restProps
}: any) => (
  <Tag
    className={classNames.use(cardClassNames.description).join(className)}
    {...restProps}
  >
    {children}
  </Tag>
)

Description.displayName = 'Description'

const Footer = ({
  children,
  className,
  tag: Tag = 'div',
  ...restProps
}: any) => (
  <Tag
    className={classNames.use(cardClassNames.footer).join(className)}
    {...restProps}
  >
    {children}
  </Tag>
)

Footer.displayName = 'Footer'

Card.Title = Title
Card.Description = Description
Card.Footer = Footer

export default Card
