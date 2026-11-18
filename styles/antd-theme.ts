import type { ThemeConfig } from 'antd'

// CS-AN-2: antd tokens from the frozen design foundation
// (vendor/oacore-design/src/foundation/, docs/upgrade/80-phase7-antd.md §1).
const searchTheme: ThemeConfig = {
  token: {
    // colors.css:80 --primary
    colorPrimary: '#b75400',
    // type.css:102 var(--link-color, var(--primary))
    colorLink: '#b75400',
    // type.css:107 var(--link-hover-color, var(--primary-dark)), colors.css:82
    colorLinkHover: '#812700',
    // type.css:35 var(--body-color, #000)
    colorText: '#000',
    // type.css:2 --headings-color: var(--gray-900), colors.css:53
    colorTextHeading: '#212121',
    // colors.css:68 --surface: 0deg 0% 100%
    colorBgContainer: '#fff',
    // type.css:3-15 --font-family-base
    fontFamily:
      "roboto, -apple-system, blinkmacsystemfont, 'Segoe UI', 'Helvetica Neue', arial, 'Noto Sans', sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji'",
    // type.css:32 var(--font-size-base, 1rem), root 16px
    fontSize: 16,
    // type.css:34
    lineHeight: 1.5,
    // component.css:5 --component-border-radius
    borderRadius: 2,
  },
  // an explicit key: no useId dependency (antd config-provider/hooks/useTheme)
  cssVar: { key: 'css-var-search' },
}

// ConfigProvider `wave`: one object for every render, as ConfigProvider
// compares its config keys by reference
export const searchWave = { disabled: true } as const

export default searchTheme
