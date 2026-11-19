// DU-20 MathMarkdown, ported from @oacore/design src/elements/math-markdown/
// math-markdown.jsx (bbc35a0) with vendor/CHANGES.md row CS-R19-3: React 19
// ignores defaultProps on function components, so the same 13 values are
// applied inside the component to props that are undefined. The statics keep
// the package's order: displayName, propTypes. ./math-markdown.css (KaTeX's
// stylesheet and fonts) is imported by styles/global/index.css at the place of
// the package's file. prop-types comes with @oacore/design; 7.F declares it
// when the package leaves
// eslint-disable-next-line import/no-extraneous-dependencies
import PropTypes from 'prop-types'
import React from 'react'

import utils from './utils'

function applyDefaults(props: any, defaults: any) {
  const out = { ...props }
  Object.keys(defaults).forEach((key) => {
    if (out[key] === undefined) out[key] = defaults[key]
  })
  return out
}

const defaultProps = {
  children: null,
  displayMode: false,
  output: 'htmlAndMathml',
  leqno: false,
  fleqn: false,
  throwOnError: true,
  errorColor: '#cc0000',
  minRuleThickness: 0,
  colorIsTextColor: false,
  strict: 'warn',
  trust: false,
  enforceOutput: false,
  breakLine: false,
}

const MathMarkdown = (_props: any) => {
  const props = applyDefaults(_props, defaultProps)
  const { children, ...rest } = props

  if (
    !rest.enforceOutput &&
    rest.output === 'mathml' &&
    !utils.hasMathMLSupport()
  )
    rest.output = 'htmlAndMathml'

  if (
    children === null ||
    children === undefined ||
    typeof children !== 'string'
  )
    return <span />

  const renderUs = utils.latexify(children, rest)
  return <span>{renderUs}</span>
}

MathMarkdown.displayName = 'MathMarkdown'

// the package applies the defaults inside the component (CS-R19-3), not as
// defaultProps
/* eslint-disable react/require-default-props */
MathMarkdown.propTypes = {
  children: PropTypes.string,
  displayMode: PropTypes.bool,
  leqno: PropTypes.bool,
  fleqn: PropTypes.bool,
  throwOnError: PropTypes.bool,
  errorColor: PropTypes.string,
  minRuleThickness: PropTypes.number,
  colorIsTextColor: PropTypes.bool,
  maxSize: PropTypes.number,
  maxExpand: PropTypes.number,
  strict: PropTypes.oneOfType([
    PropTypes.bool,
    PropTypes.string,
    PropTypes.func,
  ]),
  trust: PropTypes.oneOfType([PropTypes.bool, PropTypes.func]),
  output: PropTypes.oneOf(['html', 'mathml', 'htmlAndMathml']),
  enforceOutput: PropTypes.bool,
  breakLine: PropTypes.bool,
}

export default MathMarkdown
