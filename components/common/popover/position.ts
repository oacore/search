// DU-11 Popover: where the design's popover box goes (7.2.DU-11). The design
// Popover is Tippy 6.3.7 with its default options, so Popper 2.11.8 places
// the box: offset [0, 10]; preventOverflow with padding 2 (top, bottom) and
// 5 (left, right); flip with padding 5; computeStyles adaptive, with the
// offsets rounded to device pixels and written as a translate. This is the
// same computation for the box, written for the one case the unit has (an
// absolute box, no arrow, the viewport and its clipping ancestors as the
// boundary), so that the box lands on the same device pixels as today in
// every placement, near the viewport edges too.
type Rect = { x: number; y: number; width: number; height: number }
type ClientRect = { top: number; right: number; bottom: number; left: number }
type Sides = { top: number; right: number; bottom: number; left: number }
type Offsets = { x: number; y: number }

const BASE = ['top', 'bottom', 'right', 'left']
const VARIATIONS = BASE.reduce(
  (acc: string[], p) => acc.concat([`${p}-start`, `${p}-end`]),
  []
)
const ALL = [
  'auto',
  'auto-start',
  'auto-end',
  ...BASE.reduce(
    (acc: string[], p) => acc.concat([p, `${p}-start`, `${p}-end`]),
    []
  ),
]
const OPPOSITE: any = {
  left: 'right',
  right: 'left',
  bottom: 'top',
  top: 'bottom',
}

const OFFSET: [number, number] = [0, 10]
const PREVENT_OVERFLOW_PADDING: Sides = { top: 2, bottom: 2, left: 5, right: 5 }
const FLIP_PADDING: Sides = { top: 5, bottom: 5, left: 5, right: 5 }

const basePlacement = (placement: string) => placement.split('-')[0]
const variationOf = (placement: string) => placement.split('-')[1]
const oppositePlacement = (placement: string) =>
  placement.replace(/left|right|bottom|top/g, (m) => OPPOSITE[m])
const oppositeVariation = (placement: string) =>
  placement.replace(/start|end/g, (m) => (m === 'start' ? 'end' : 'start'))
const mainAxisOf = (placement: string) =>
  ['top', 'bottom'].indexOf(placement) >= 0 ? 'x' : 'y'
const within = (min: number, value: number, max: number) =>
  Math.max(min, Math.min(value, max))

// getOffsetParent: null stands for the window
const offsetParentOf = (element: HTMLElement): HTMLElement | null => {
  if (getComputedStyle(element).position === 'fixed') return null
  let parent = element.offsetParent as HTMLElement | null
  while (
    parent &&
    ['table', 'td', 'th'].indexOf(parent.nodeName.toLowerCase()) >= 0 &&
    getComputedStyle(parent).position === 'static'
  )
    parent = parent.offsetParent as HTMLElement | null
  if (
    parent &&
    (parent.nodeName === 'HTML' ||
      (parent.nodeName === 'BODY' &&
        getComputedStyle(parent).position === 'static'))
  )
    return null
  return parent
}

const windowScrollBarX = (element: Element) => {
  const html = element.ownerDocument.documentElement
  return html.getBoundingClientRect().left + window.pageXOffset
}

const isScrollParent = (element: Element) => {
  const { overflow, overflowX, overflowY } = getComputedStyle(element)
  return /auto|scroll|overlay|hidden/.test(overflow + overflowY + overflowX)
}

// getCompositeRect: the reference relative to the box's offset parent
const compositeRect = (
  reference: Element,
  offsetParent: HTMLElement | null
): Rect => {
  const rect = reference.getBoundingClientRect()
  let scroll = { left: 0, top: 0 }
  let offsets = { x: 0, y: 0 }
  const html = reference.ownerDocument.documentElement
  if (!offsetParent) {
    scroll = { left: window.pageXOffset, top: window.pageYOffset }
    offsets = { x: windowScrollBarX(html), y: 0 }
  } else {
    if (offsetParent.nodeName !== 'BODY' || isScrollParent(html))
      scroll = { left: offsetParent.scrollLeft, top: offsetParent.scrollTop }
    const parentRect = offsetParent.getBoundingClientRect()
    const scaleX =
      offsetParent.offsetWidth > 0
        ? Math.round(parentRect.width) / offsetParent.offsetWidth || 1
        : 1
    const scaleY =
      offsetParent.offsetHeight > 0
        ? Math.round(parentRect.height) / offsetParent.offsetHeight || 1
        : 1
    offsets = {
      x: parentRect.left / scaleX + offsetParent.clientLeft,
      y: parentRect.top / scaleY + offsetParent.clientTop,
    }
  }
  return {
    x: rect.left + scroll.left - offsets.x,
    y: rect.top + scroll.top - offsets.y,
    width: rect.width,
    height: rect.height,
  }
}

// getLayoutRect: the box's size
const layoutSize = (element: HTMLElement) => {
  const rect = element.getBoundingClientRect()
  let width = element.offsetWidth
  let height = element.offsetHeight
  if (Math.abs(rect.width - width) <= 1) width = rect.width
  if (Math.abs(rect.height - height) <= 1) height = rect.height
  return { width, height }
}

const scrollParents = (node: Element | null): Element[] => {
  const out: Element[] = []
  let n = node
  while (n && n.nodeType === 1 && n.nodeName !== 'HTML') {
    if (n.nodeName === 'BODY') break
    if (isScrollParent(n)) out.push(n)
    n = n.parentElement
  }
  return out
}

const viewportClientRect = (): ClientRect => {
  const html = document.documentElement
  const vv = (window as any).visualViewport
  let width = html.clientWidth
  let height = html.clientHeight
  let x = 0
  let y = 0
  if (vv) {
    width = vv.width
    height = vv.height
    // Popper's isLayoutViewport: every browser but Safari
    if (!/^((?!chrome|android).)*safari/i.test(navigator.userAgent)) {
      x = vv.offsetLeft
      y = vv.offsetTop
    }
  }
  x += windowScrollBarX(html)
  return { top: y, left: x, right: x + width, bottom: y + height }
}

// getClippingRect for the box (an absolute element): the viewport, cut by the
// clipping ancestors that hold its offset parent
const clippingRect = (box: HTMLElement): ClientRect => {
  const offsetParent = offsetParentOf(box)
  const parents = offsetParent
    ? scrollParents(box.parentElement).filter(
        (p) => p.contains(offsetParent) && p.nodeName !== 'BODY'
      )
    : []
  return parents.reduce((acc, parent) => {
    const r = parent.getBoundingClientRect()
    const top = r.top + parent.clientTop
    const left = r.left + parent.clientLeft
    return {
      top: Math.max(top, acc.top),
      right: Math.min(left + parent.clientWidth, acc.right),
      bottom: Math.min(top + parent.clientHeight, acc.bottom),
      left: Math.max(left, acc.left),
    }
  }, viewportClientRect())
}

const computeOffsets = (
  reference: Rect,
  size: { width: number; height: number },
  placement: string
): Offsets => {
  const base = basePlacement(placement)
  const variation = variationOf(placement)
  const commonX = reference.x + reference.width / 2 - size.width / 2
  const commonY = reference.y + reference.height / 2 - size.height / 2
  let offsets: Offsets
  switch (base) {
    case 'top':
      offsets = { x: commonX, y: reference.y - size.height }
      break
    case 'bottom':
      offsets = { x: commonX, y: reference.y + reference.height }
      break
    case 'right':
      offsets = { x: reference.x + reference.width, y: commonY }
      break
    case 'left':
      offsets = { x: reference.x - size.width, y: commonY }
      break
    default:
      offsets = { x: reference.x, y: reference.y }
  }
  const axis = base ? mainAxisOf(base) : null
  if (axis) {
    const len = axis === 'y' ? 'height' : 'width'
    if (variation === 'start')
      offsets[axis] -= reference[len] / 2 - size[len] / 2
    else if (variation === 'end')
      offsets[axis] += reference[len] / 2 - size[len] / 2
  }
  return offsets
}

// distanceAndSkiddingToXY
const offsetOf = (placement: string): Offsets => {
  const base = basePlacement(placement)
  const invert = ['left', 'top'].indexOf(base) >= 0 ? -1 : 1
  const skidding = OFFSET[0] * invert
  const distance = OFFSET[1] * invert
  return ['left', 'right'].indexOf(base) >= 0
    ? { x: distance, y: skidding }
    : { x: skidding, y: distance }
}

type State = {
  reference: Element
  referenceRect: Rect
  size: { width: number; height: number }
  clip: ClientRect
}

const detectOverflow = (state: State, placement: string, padding: Sides) => {
  const referenceClientRect = state.reference.getBoundingClientRect()
  const offsets = computeOffsets(
    {
      x: referenceClientRect.left,
      y: referenceClientRect.top,
      width: referenceClientRect.width,
      height: referenceClientRect.height,
    },
    state.size,
    placement
  )
  const rect = {
    top: offsets.y,
    left: offsets.x,
    bottom: offsets.y + state.size.height,
    right: offsets.x + state.size.width,
  }
  const overflow: any = {
    top: state.clip.top - rect.top + padding.top,
    bottom: rect.bottom - state.clip.bottom + padding.bottom,
    left: state.clip.left - rect.left + padding.left,
    right: rect.right - state.clip.right + padding.right,
  }
  const offset: any = offsetOf(placement)
  Object.keys(overflow).forEach((key) => {
    const multiply = ['right', 'bottom'].indexOf(key) >= 0 ? 1 : -1
    const axis = ['top', 'bottom'].indexOf(key) >= 0 ? 'y' : 'x'
    overflow[key] += offset[axis] * multiply
  })
  return overflow as Sides
}

const autoPlacements = (state: State, placement: string) => {
  const variation = variationOf(placement)
  const placements = variation ? VARIATIONS : BASE
  const allowed = placements.filter((p) => ALL.indexOf(p) >= 0)
  const overflows: any = {}
  allowed.forEach((p) => {
    overflows[p] = (detectOverflow(state, p, FLIP_PADDING) as any)[
      basePlacement(p)
    ]
  })
  return Object.keys(overflows).sort((a, b) => overflows[a] - overflows[b])
}

// flip's side of the variation: vertical-start, vertical-end, ...
const MAIN_VARIATION_SIDE = {
  'true-true': 'right',
  'true-false': 'left',
  'false-true': 'bottom',
  'false-false': 'top',
}

// the flip modifier: the placement the box takes
const flip = (state: State, preferred: string) => {
  const base = basePlacement(preferred)
  const isBase = base === preferred
  let fallbacks: string[] = []
  if (base !== 'auto') {
    fallbacks = isBase
      ? [oppositePlacement(preferred)]
      : [
          oppositeVariation(preferred),
          oppositePlacement(preferred),
          oppositeVariation(oppositePlacement(preferred)),
        ]
  }
  const placements = [preferred, ...fallbacks].reduce(
    (acc: string[], p) =>
      acc.concat(basePlacement(p) === 'auto' ? autoPlacements(state, p) : p),
    []
  )
  const checksMap = new Map()
  let makeFallbackChecks = true
  let firstFitting = placements[0]
  placements.some((placement) => {
    const placementBase = basePlacement(placement)
    const isStart = variationOf(placement) === 'start'
    const isVertical = ['top', 'bottom'].indexOf(placementBase) >= 0
    const len = isVertical ? 'width' : 'height'
    const overflow: any = detectOverflow(state, placement, FLIP_PADDING)
    let mainVariationSide = (MAIN_VARIATION_SIDE as any)[
      `${isVertical}-${isStart}`
    ]
    if (state.referenceRect[len] > state.size[len])
      mainVariationSide = oppositePlacement(mainVariationSide)
    const altVariationSide = oppositePlacement(mainVariationSide)
    const checks = [
      overflow[placementBase] <= 0,
      overflow[mainVariationSide] <= 0,
      overflow[altVariationSide] <= 0,
    ]
    if (checks.every(Boolean)) {
      firstFitting = placement
      makeFallbackChecks = false
      return true
    }
    checksMap.set(placement, checks)
    return false
  })
  if (makeFallbackChecks) {
    for (let i = 3; i > 0; i--) {
      const fitting = placements.find((p) => {
        const checks = checksMap.get(p)
        return checks ? checks.slice(0, i).every(Boolean) : false
      })
      if (fitting) {
        firstFitting = fitting
        break
      }
    }
  }
  return firstFitting
}

// the preventOverflow modifier (main axis, tether, no arrow)
const preventOverflow = (state: State, placement: string, offsets: Offsets) => {
  const overflow: any = detectOverflow(
    state,
    placement,
    PREVENT_OVERFLOW_PADDING
  )
  const base = basePlacement(placement)
  const variation = variationOf(placement)
  const isBase = !variation
  const axis = mainAxisOf(base)
  const mainSide = axis === 'y' ? 'top' : 'left'
  const altSide = axis === 'y' ? 'bottom' : 'right'
  const len = axis === 'y' ? 'height' : 'width'
  const offset = offsets[axis]
  const min = offset + overflow[mainSide]
  const max = offset - overflow[altSide]
  const additive = -state.size[len] / 2
  const minLen =
    variation === 'start' ? state.referenceRect[len] : state.size[len]
  const maxLen =
    variation === 'start' ? -state.size[len] : -state.referenceRect[len]
  const minOffset = isBase ? state.referenceRect[len] / 2 - additive : minLen
  const maxOffset = isBase ? -state.referenceRect[len] / 2 + additive : maxLen
  const offsetModifierValue = (offsetOf(placement) as any)[axis] || 0
  const tetherMin = offset + minOffset - offsetModifierValue
  const tetherMax = offset + maxOffset - offsetModifierValue
  return {
    ...offsets,
    [axis]: within(Math.min(min, tetherMin), offset, Math.max(max, tetherMax)),
  }
}

const unset = { top: 'auto', right: 'auto', bottom: 'auto', left: 'auto' }

// one update of the box: its placement and its style, as Popper writes it
export const placeBox = (
  reference: Element,
  box: HTMLElement,
  preferred: string
) => {
  const offsetParent = offsetParentOf(box)
  const state: State = {
    reference,
    referenceRect: compositeRect(reference, offsetParent),
    size: layoutSize(box),
    clip: clippingRect(box),
  }
  const placement = flip(state, preferred)
  let offsets = computeOffsets(state.referenceRect, state.size, placement)
  const offset = offsetOf(placement)
  offsets = { x: offsets.x + offset.x, y: offsets.y + offset.y }
  offsets = preventOverflow(state, placement, offsets)

  // computeStyles: adaptive, gpuAcceleration, offsets rounded
  const base = basePlacement(placement)
  const variation = variationOf(placement)
  let { x, y } = offsets
  let sideX = 'left'
  let sideY = 'top'
  const parent: any = offsetParent || document.documentElement
  let heightProp = 'clientHeight'
  let widthProp = 'clientWidth'
  if (!offsetParent && getComputedStyle(parent).position !== 'static') {
    heightProp = 'scrollHeight'
    widthProp = 'scrollWidth'
  }
  if (
    base === 'top' ||
    ((base === 'left' || base === 'right') && variation === 'end')
  ) {
    sideY = 'bottom'
    y -= parent[heightProp] - state.size.height
  }
  if (
    base === 'left' ||
    ((base === 'top' || base === 'bottom') && variation === 'end')
  ) {
    sideX = 'right'
    x -= parent[widthProp] - state.size.width
  }
  const dpr = window.devicePixelRatio || 1
  x = Math.round(x * dpr) / dpr || 0
  y = Math.round(y * dpr) / dpr || 0
  const style: any = {
    position: 'absolute',
    ...unset,
    [sideY]: '0',
    [sideX]: '0',
    transform:
      dpr <= 1 ? `translate(${x}px, ${y}px)` : `translate3d(${x}px, ${y}px, 0)`,
  }
  return { placement, style }
}

// the box's distance on the side that faces the reference (the interactive
// border check)
export const distanceOf = (placement: string) => offsetOf(placement)
