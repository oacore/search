// DU-18 Footer, ported from @oacore/design src/elements/footer/footer.jsx
// (bbc35a0; no vendor/CHANGES.md row). The links stay hard-coded (D15).
// Icon and MathMarkdown are the ports; Link and BaseLink are the package's
// until they leave at 7.F. The function names and displayName statics are the
// lib's.
import React from 'react'
import { Link as LinkFoot } from '@oacore/design'
import { BaseLink as Link } from '@oacore/design/lib/elements/link'

import footerClassNames from './class-names'

import * as classNames from 'components/common/class-names/namespace'
import IconFoot from 'components/common/icon'
import MathMarkdown from 'components/common/math-markdown'

const MenuListItem = ({
  children,
  href,
  className = '',
  tag: Tag = 'li',
  ...restProps
}: any) => (
  <Tag
    {...restProps}
    className={classNames.use(footerClassNames.item).join(className)}
  >
    <a href={href}>{children}</a>
  </Tag>
)
MenuListItem.displayName = 'MenuListItem'

const MenuList = ({ title, children, className = '' }: any) => {
  const items = React.Children.map(children, (child) => {
    if (child.type !== MenuListItem) return null
    return React.cloneElement(child, {
      key: child.props.href,
      tag: child.props.tag ?? 'li',
    })
  })

  return (
    <div>
      <h6 className={footerClassNames.menuTitle}>{title}</h6>
      <ul className={`${footerClassNames.list} ${className}`}>{items}</ul>
    </div>
  )
}
MenuList.displayName = 'MenuList'

const Card = () => (
  <div className={footerClassNames.card}>
    <div className={footerClassNames.cardContent}>
      <h6 className={footerClassNames.cardTitle}>Writing about CORE?</h6>
      <p className={footerClassNames.cardDesc}>
        Discover our{' '}
        <LinkFoot href="/about/research-outputs">research outputs</LinkFoot> and
        cite our work.
      </p>{' '}
    </div>
    <IconFoot
      src="#writing"
      alt="writing"
      className={footerClassNames.cardImg}
    />
  </div>
)
Card.displayName = 'Card'

const Footer = ({ className }: any) => (
  <footer
    className={classNames.use(footerClassNames.footer).join(className)}
    id="footer"
  >
    <div className={footerClassNames.container}>
      <div className={classNames.use(footerClassNames.sectionLogos)}>
        <div className={footerClassNames.logos}>
          <LinkFoot href="https://core.ac.uk">
            <IconFoot
              src="#coreLogo"
              alt="core logo"
              className={footerClassNames.footerMainLogo}
            />
          </LinkFoot>
        </div>
        <p className={footerClassNames.text}>
          CORE (COnnecting REpositories) is a not-for-profit service supported
          by{' '}
          <Link href="https://core.ac.uk/governance/supporters#membership-list">
            <MathMarkdown>CORE Members.</MathMarkdown>
          </Link>
        </p>
      </div>
      <menu className={classNames.use(footerClassNames.menu)}>
        <MenuList title="Product">
          <MenuList.Item href="/services">Services</MenuList.Item>
          <MenuList.Item href="/membership">Membership</MenuList.Item>
          <MenuList.Item href="/sponsorship">Sponsorship</MenuList.Item>
          <MenuList.Item href="/innovations/labs">Labs</MenuList.Item>
        </MenuList>
        <MenuList title="Organisation">
          <MenuList.Item href="/about">About us</MenuList.Item>
          <MenuList.Item href="/about#our-mission">Governance</MenuList.Item>
          <MenuList.Item href="/about#team">Team</MenuList.Item>
          <MenuList.Item href="/benefits">Data providers</MenuList.Item>
        </MenuList>
        <MenuList title="Support">
          <MenuList.Item href="/terms">Terms</MenuList.Item>
          <MenuList.Item href="/faq">FAQs</MenuList.Item>
          <MenuList.Item href="https://blog.core.ac.uk/">Blog</MenuList.Item>
          <MenuList.Item href="/about#contact">Contact us</MenuList.Item>
        </MenuList>
      </menu>
      <div
        className={classNames.use(
          footerClassNames.section,
          footerClassNames.sectionCard
        )}
      >
        <Card />
        <div className={footerClassNames.contactWrapper}>
          <span className={footerClassNames.contact}>Follow us:</span>
          <div className={footerClassNames.footerIcons}>
            <Link target="_blank" href="https://twitter.com/oacore">
              <IconFoot
                src="#twitter"
                alt="twitter"
                className={footerClassNames.footerIcon}
              />
            </Link>
            <Link
              target="_blank"
              href="https://www.linkedin.com/company/coreoa"
            >
              <IconFoot
                src="#linkedin"
                alt="linkedin"
                className={footerClassNames.footerIcon}
              />
            </Link>
            <Link target="_blank" href="https://github.com/oacore">
              <IconFoot
                src="#github"
                alt="github"
                className={footerClassNames.footerIcon}
              />
            </Link>
          </div>
        </div>
      </div>
    </div>
    <div className={footerClassNames.bottom}>
      <LinkFoot className={footerClassNames.bottomLink} href="/accessibility">
        Accessibility
      </LinkFoot>
      <LinkFoot className={footerClassNames.bottomLink} href="/cookies">
        Cookies
      </LinkFoot>
      <LinkFoot className={footerClassNames.bottomLink} href="/privacy">
        Privacy
      </LinkFoot>
    </div>
  </footer>
)
Footer.displayName = 'Footer'
MenuList.Item = MenuListItem

export default Footer
