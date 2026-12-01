// DU-21 ProgressSpinner on antd Spin (7.2.DU-21), restyled to the design:
// @oacore/design src/elements/progress-spinner/progress-spinner.jsx (bbc35a0).
// Spin is the root, with antd's own prefix; its element has no box (display:
// contents) and passes every inherited value of its parent through, so only
// the indicator draws. The indicator is the owned SVG of the design, with the
// design's class names (styled by the frozen design CSS beside this file, which
// left styles/global/pending/ when the TextField became the DU-07 unit, whose
// progress addon renders this unit): determinate
// (value / max as a stroke dash array) and indeterminate (no value). The rest
// props, the class name, the ref and the children go to the SVG, as in the
// design. antd's live region (aria-live, aria-busy) is not set: the design
// spinner has none.
import React, { forwardRef } from 'react'
import Spin from 'antd/es/spin'

import * as classNames from 'components/common/class-names/namespace'

// the package's CSS-module names (spinner and indeterminate)
const spinnerClassNames = {
  spinner: 'styles-spinner-3zm_K',
  indeterminate: 'styles-indeterminate-24wOy',
}

const progressValues = (value: any, max: any, { radius = 9 } = {}) => {
  if (value == null) return null

  const length = Math.round(2 * Math.PI * radius)
  const filled = Math.min(Math.round((value / max) * length), length)
  const empty = length - filled
  return [filled, empty].join(' ')
}

// Spin clones its indicator with antd's dot class, style and percent; the
// owned SVG takes only the design's props (`svg`), so antd's dot rules
// (position, display, font-size) never reach it
const Indicator = ({ svg }: any) => {
  const { svgRef, children, className, value, max, htmlProps } = svg
  return (
    <svg
      ref={svgRef}
      className={classNames
        .use(
          spinnerClassNames.spinner,
          value == null && spinnerClassNames.indeterminate
        )
        .join(className)}
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      {...htmlProps}
    >
      <circle
        strokeWidth="2"
        strokeLinecap="butt"
        strokeDasharray={progressValues(value, max) as string | undefined}
        cx="12"
        cy="12"
        r="9"
      />
      {children}
    </svg>
  )
}

// Spin's root: no box, the parent's inherited values (antd's reset sets
// color, font and list-style there); where display: contents is not supported
// the root's class makes it an inline flex box of the SVG's size
// (progress-spinner.css, in the global CSS)
const ROOT = {
  display: 'contents',
  color: 'inherit',
  fontSize: 'inherit',
  fontFamily: 'inherit',
  lineHeight: 'inherit',
  listStyle: 'inherit',
}

const ProgressSpinner = forwardRef(
  ({ children, className, value, max = 1.0, ...htmlProps }: any, ref) => (
    <Spin
      // the interactive defaults, explicit (80 §3): spinning at once, inline
      spinning
      delay={0}
      fullscreen={false}
      percent={undefined}
      className="progress-spinner-box"
      style={ROOT}
      aria-live={undefined}
      aria-busy={undefined}
      indicator={
        <Indicator
          svg={{ svgRef: ref, children, className, value, max, htmlProps }}
        />
      }
    />
  )
)

ProgressSpinner.displayName = 'ProgressSpinner'

export default ProgressSpinner
