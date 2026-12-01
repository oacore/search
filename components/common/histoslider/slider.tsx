// DU-19, ported from @oacore/design src/elements/histoslider/slider.jsx
// (bbc35a0; no vendor/CHANGES.md row). The statics keep the package's order:
// displayName, propTypes
import React, { useEffect, useState } from 'react'
import PropTypes from 'prop-types'

import histosliderClassNames from './class-names'

const Slider = ({
  selection: propsSelection,
  scale,
  width,
  height,
  reset,
  rangeColor,
  unselectedColor,
  showLabels,
  onChange,
  dragChange,
}: any) => {
  const [dragging, setDragging] = useState(false)
  const [dragIndex, setDragIndex] = useState<any>()

  const dragStart = (index: number, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!dragging) {
      setDragging(true)
      setDragIndex(index)

      dragChange(true)
    }
  }

  const dragEnd = (e: MouseEvent) => {
    e.stopPropagation()

    setDragging(false)
    setDragIndex(null)

    dragChange(false)
  }

  useEffect(() => {
    window.addEventListener('mouseup', dragEnd, false)

    return () => window.removeEventListener('mouseup', dragEnd, false)
  }, [])

  const dragFromSVG = (e: React.MouseEvent) => {
    if (!dragging) {
      const selection = [...propsSelection]
      const selected = scale.invert(e.nativeEvent.offsetX)
      let svgDragIndex

      if (
        Math.abs(selected - selection[0]) > Math.abs(selected - selection[1])
      ) {
        selection[1] = selected
        svgDragIndex = 0
      } else {
        selection[0] = selected
        svgDragIndex = 1
      }
      onChange(selection)
      setDragging(true)
      setDragIndex(svgDragIndex)
      dragChange(true)
    }
  }

  const mouseMove = (e: React.MouseEvent) => {
    if (dragging) {
      const selection = [...propsSelection]
      selection[dragIndex] = Math.round(scale.invert(e.nativeEvent.offsetX))
      onChange(selection)
    }
  }

  const selectionWidth = Math.abs(
    scale(propsSelection[1]) - scale(propsSelection[0])
  )
  const selectionSorted = Array.from(propsSelection).sort(
    (a: any, b: any) => +a - +b
  )

  return (
    <div className={histosliderClassNames.range}>
      {showLabels ? (
        <>
          <div className={histosliderClassNames.labelLeft}>
            {propsSelection[0]}
          </div>
          <div className={histosliderClassNames.labelRight}>
            {propsSelection[1] - 1}
          </div>
        </>
      ) : null}

      <svg
        style={{ overflow: 'visible', marginBottom: showLabels ? '4rem' : '0' }}
        height={height}
        width={width}
        onMouseDown={dragFromSVG}
        onDoubleClick={reset}
        onMouseMove={mouseMove}
      >
        <rect height={4} fill={unselectedColor} x={0} y={10} width={width} />
        <rect
          height={4}
          fill={rangeColor}
          x={scale(selectionSorted[0])}
          y={10}
          width={selectionWidth}
        />
        {propsSelection.map((m: number, i: number) => (
          <g
            tabIndex={0}
            transform={`translate(${scale(m)}, 0)`}
            key={`handle-${m}`}
            style={{ outline: 'none' }}
          >
            <circle
              style={{ fill: rangeColor, stroke: rangeColor }}
              r={9}
              cx={0}
              cy={12.5}
              strokeWidth="1"
            />
            <circle
              style={{ fill: rangeColor, stroke: rangeColor }}
              onMouseDown={dragStart.bind(this, i)}
              r={9}
              cx={0}
              cy={12}
              strokeWidth="1"
              className={histosliderClassNames.rangeDots}
            />
          </g>
        ))}
      </svg>
    </div>
  )
}

Slider.displayName = 'Slider'

// the package declares no defaults
/* eslint-disable react/require-default-props */
Slider.propTypes = {
  selection: PropTypes.arrayOf(PropTypes.number).isRequired,
  height: PropTypes.number,
  width: PropTypes.number,
  scale: PropTypes.func,
  reset: PropTypes.func,
  dragChange: PropTypes.func,
  onChange: PropTypes.func,
  showLabels: PropTypes.bool,
  rangeColor: PropTypes.string,
  unselectedColor: PropTypes.string,
}

export default Slider
