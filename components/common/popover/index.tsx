// DU-11 Popover on antd Popover (7.2.DU-11), restyled to the design:
// @oacore/design src/modules/popover/popover.jsx (bbc35a0), which is Tippy
// 6.3.7 (@tippyjs/react 4.2.6, headless) around the design Card.
// antd's Popover (`antd/es/popover`, antd's own prefix) puts its trigger's
// handlers on the reference (hover and focus by default, click, none when
// `visible` is given) and renders the content in its portal, into the
// design's own popover root: the `[data-tippy-root]` <div> with its
// `tippy-<n>` id, which goes into <body> (into the reference's parent when
// interactive) when the popover shows and leaves it when it hides, as the
// design's does. antd's root, container and content elements are
// `display: contents` wrappers there (inline semantic styles); the
// container's role="tooltip" and id go before the root is first attached, so
// the accessibility tree is the design's: the reference's aria-describedby
// names the root, whose text is the content. The content is the design Card
// (the DU-04 unit) with the design's `popover-content` class and the
// caller's class name, drawn by the frozen design CSS (next to this file).
// antd's Popover rules never reach the page
// (styles/antd-extract/units.js lists its paths only, so the runtime injects
// none and the CSS holds none), and its motion is off (an empty motion
// name).
// antd's own open state stays false: for each event its trigger listens to,
// Tippy's listener of that event runs instead (below, Tippy's logic on this
// component's elements), which shows and hides the root. So antd's trigger
// does no alignment, scroll watching or resize observing (ResizeObserver,
// which some browsers of .browserslistrc and jsdom lack), and the design's
// behaviour stays where antd's differs:
// - position.ts places the root as Popper does for Tippy;
// - showing on mouseenter or focus is immediate, hiding on mouseleave or blur
//   waits for the next animation frame (Tippy's delay 0); `delay` is Tippy's
//   (none for focus or touch input);
// - a mousedown anywhere hides it (Tippy's hideOnClick), and the focus that
//   the mousedown gives the reference does not show it again; with touch
//   input a mousedown on the reference does not hide it;
// - a reference with the `disabled` attribute never shows it;
// - `trigger="click"` toggles it on click, `visible` controls it with no
//   trigger;
// - interactive: the root goes after the reference, the reference gets
//   aria-expanded and no aria-describedby, the pointer may cross the 10 px
//   gap and a 2 px border without hiding it, and focus leaving the root
//   hides it (`hideOnBlur`);
// - leaving the window blurs a focused reference whose popover is hidden.
// The antd props with an interactive default are set explicitly (80 §3):
// trigger, mouseEnterDelay, mouseLeaveDelay (Tippy's delay, in seconds) and
// arrow={false}.
import React, {
  cloneElement,
  forwardRef,
  isValidElement,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import AntdPopover from 'antd/es/popover'

import { distanceOf, placeBox } from './position'

import Card from 'components/common/card'
import * as classNames from 'components/common/class-names/namespace'

// the package's CSS-module names (of the design's popover sheet)
const popoverClassNames = { content: 'popover-content-3mgoY' }

// antd's Popover with the props of its trigger (focusDelay, blurDelay) that
// its types leave out
const AntPopover: any = AntdPopover

const Z_INDEX = 9999
const INTERACTIVE_BORDER = 2
const TOUCH_OPTIONS = { passive: true, capture: true }
// antd's root, container and content elements: boxes the design does not have
const WRAPPER_STYLE = { display: 'contents' }
// antd's root while closed has pointer-events: none: the design's root says
// (none, or auto when interactive)
const ROOT_STYLE = { display: 'contents', pointerEvents: 'inherit' }

// the window's timers through a reference: SWC's usage polyfills would add
// web.timers (timer arguments for IE 9, which these calls do not pass) to the
// routes' first-loaded core-js set
const timers: any = typeof window === 'undefined' ? null : window

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect

// ---------- the input of the page (Tippy's currentInput) ----------
const currentInput = { isTouch: false }
let lastMouseMoveTime = 0
let idCounter = 0
const references = new WeakMap<Element, any>()

const onDocumentMouseMove = () => {
  const now = performance.now()
  if (now - lastMouseMoveTime < 20) {
    currentInput.isTouch = false
    document.removeEventListener('mousemove', onDocumentMouseMove)
  }
  lastMouseMoveTime = now
}
const onDocumentTouchStart = () => {
  if (currentInput.isTouch) return
  currentInput.isTouch = true
  if (window.performance)
    document.addEventListener('mousemove', onDocumentMouseMove)
}
const onWindowBlur = () => {
  const active: any = document.activeElement
  const instance = active && references.get(active)
  if (instance && active.blur && !instance.isVisible) active.blur()
}
const bindGlobalEventListeners = () => {
  document.addEventListener('touchstart', onDocumentTouchStart, TOUCH_OPTIONS)
  window.addEventListener('blur', onWindowBlur)
}

// tippy's placement names to antd's (its alignment classes only)
const ANTD_PLACEMENTS: any = {
  'top': 'top',
  'top-start': 'topLeft',
  'top-end': 'topRight',
  'bottom': 'bottom',
  'bottom-start': 'bottomLeft',
  'bottom-end': 'bottomRight',
  'left': 'left',
  'left-start': 'leftTop',
  'left-end': 'leftBottom',
  'right': 'right',
  'right-start': 'rightTop',
  'right-end': 'rightBottom',
}
// tippy's trigger events to antd's actions
const ANTD_ACTIONS: any = {
  mouseenter: 'hover',
  focus: 'focus',
  focusin: 'focus',
  click: 'click',
}
// the handlers antd's trigger may put on the reference
const REFERENCE_EVENTS = [
  'onMouseEnter',
  'onMouseLeave',
  'onPointerEnter',
  'onPointerLeave',
  'onFocus',
  'onBlur',
  'onClick',
  'onTouchStart',
  'onContextMenu',
  'onMouseMove',
  'onMouseDown',
]

const fillRef = (ref: any, node: any) => {
  if (typeof ref === 'function') ref(node)
  else if (ref && typeof ref === 'object') ref.current = node
}

// The reference as antd's trigger sees it: for each event antd's trigger
// listens to (its handler props), the caller's element gets Tippy's listener
// of that event and then the caller's own handler. antd's handlers are not
// called: its open state stays false, and they would call flushSync, which
// React refuses during a commit (a blur when a modal takes the focus).
// antd's class name (`ant-popover-open`) and aria-describedby do not go to
// the element either: the design's aria-describedby is set as Tippy sets it
const Reference = forwardRef(
  ({ element, intercept, ...props }: any, ref: any) => {
    const handlers: any = {}
    REFERENCE_EVENTS.forEach((name) => {
      if (props[name]) handlers[name] = intercept(name, element.props[name])
    })
    const elementRef = element.props.ref
    return cloneElement(element, {
      ...handlers,
      ref: (node: any) => {
        fillRef(ref, node)
        fillRef(elementRef, node)
      },
    })
  }
)
Reference.displayName = 'Reference'

const Popover: any = ({
  content,
  visible,
  interactive = false,
  trigger = visible !== undefined ? undefined : 'mouseenter focus',
  placement = 'auto',
  hideOnBlur = true,
  delay = 0,
  className,
  children,
  tag: Tag = 'div',
}: any) => {
  const controlled = visible !== undefined
  const mergedTrigger = controlled ? 'manual' : trigger
  const [showDelay, hideDelay] = Array.isArray(delay) ? delay : [delay, delay]

  // null only on the server, where no effect or handler reads it
  const [container] = useState(
    () =>
      (typeof document === 'undefined'
        ? null
        : document.createElement('div')) as HTMLDivElement
  )
  // antd renders its popup (into the detached root) from the first show on
  const [rendered, setRendered] = useState(false)
  const [boxPlacement, setBoxPlacement] = useState<string | undefined>()

  // the instance: Tippy's state and props, read by the listeners
  const self = useRef<any>(null)
  if (!self.current) {
    self.current = {
      isVisible: false,
      isMounted: false,
      isDestroyed: false,
      isVisibleFromClick: false,
      didHideDueToDocumentMouseDown: false,
      didTouchMove: false,
      lastTriggerEvent: null,
      reference: null,
      hasAriaExpanded: false,
      placement: undefined,
      mouseMoveListeners: [],
      hideFrame: 0,
      showTimeout: 0,
      hideTimeout: 0,
      renders: 1,
      pendingMount: false,
      mountToken: 0,
      rendered: false,
    }
  }
  const inst = self.current
  if (!inst.setReference) {
    inst.setReference = (node: any) => {
      inst.reference = node
    }
  }
  inst.props = {
    interactive,
    trigger: mergedTrigger,
    hideOnClick: !controlled,
    hideOnBlur,
    placement,
    delay: [showDelay, hideDelay],
  }

  // ---------- Tippy's instance, on this component's elements ----------
  if (!inst.api) {
    const getReference = () => inst.reference
    const getDocument = () => document
    // the functions that the earlier ones call (defined below)
    const later: any = {}

    const clearDelayTimeouts = () => {
      timers.clearTimeout(inst.showTimeout)
      timers.clearTimeout(inst.hideTimeout)
      cancelAnimationFrame(inst.hideFrame)
    }

    // Tippy's getDelay: none for touch or focus input, or while hiding
    const getDelay = (isShow: boolean) => {
      if (
        (inst.isMounted && !inst.isVisible) ||
        currentInput.isTouch ||
        (inst.lastTriggerEvent && inst.lastTriggerEvent.type === 'focus')
      )
        return 0
      return inst.props.delay[isShow ? 0 : 1] || 0
    }

    const handleStyles = (fromHide = false) => {
      container.style.pointerEvents =
        inst.props.interactive && !fromHide ? '' : 'none'
      container.style.zIndex = `${Z_INDEX}`
    }

    const handleAriaContentAttribute = () => {
      if (inst.props.interactive) return
      const attr = 'aria-describedby'
      const node = getReference()
      if (!node) return
      const { id } = container
      const currentValue = node.getAttribute(attr)
      if (inst.isVisible)
        node.setAttribute(attr, currentValue ? `${currentValue} ${id}` : id)
      else {
        const nextValue =
          currentValue && currentValue.replace(id, '').replace(/^\s+|\s+$/g, '')
        if (nextValue) node.setAttribute(attr, nextValue)
        else node.removeAttribute(attr)
      }
    }

    const handleAriaExpandedAttribute = () => {
      if (inst.hasAriaExpanded || !inst.props.interactive) return
      const node = getReference()
      if (node)
        node.setAttribute('aria-expanded', inst.isVisible ? 'true' : 'false')
    }

    const update = () => {
      if (!inst.isMounted || !getReference()) return
      const next = placeBox(getReference(), container, inst.props.placement)
      Object.assign(container.style, next.style)
      if (next.placement !== inst.placement) {
        inst.placement = next.placement
        setBoxPlacement(next.placement)
      }
    }
    const onScrollOrResize = () => update()

    const mount = () => {
      // antd renders its popup into the root from the first show on: the
      // root of a first show is attached after that render
      if (!container.firstChild) {
        if (!inst.rendered) {
          inst.rendered = true
          setRendered(true)
        }
        inst.pendingMount = true
        return
      }
      inst.pendingMount = false
      const node = getReference()
      const parentNode = inst.props.interactive
        ? node.parentNode
        : document.body
      // antd's container (role="tooltip", its own id) is no box of the
      // design's: both attributes go while the root is detached
      // (children, not `:scope`, which old browsers of .browserslistrc lack)
      Array.prototype.forEach.call(container.children, (root: Element) =>
        Array.prototype.forEach.call(root.children, (el: Element) => {
          if (el.getAttribute('role') !== 'tooltip') return
          el.removeAttribute('role')
          el.removeAttribute('id')
        })
      )
      if (!parentNode.contains(container)) parentNode.appendChild(container)
      inst.isMounted = true
      // Popper's initial styles, then its first update
      Object.assign(container.style, {
        position: 'absolute',
        left: '0',
        top: '0',
        margin: '0',
      })
      window.addEventListener('scroll', onScrollOrResize, {
        capture: true,
        passive: true,
      } as any)
      window.addEventListener('resize', onScrollOrResize, {
        passive: true,
      } as any)
      // Popper's first update and then Tippy's onFirstUpdate, each in a
      // microtask as Popper runs them
      inst.mountToken += 1
      const token = inst.mountToken
      Promise.resolve()
        .then(() => {
          if (token === inst.mountToken) update()
        })
        .then(() => {
          if (token !== inst.mountToken || !inst.isVisible) return
          container.getBoundingClientRect()
          container.style.transition = ''
          handleAriaContentAttribute()
          handleAriaExpandedAttribute()
        })
    }

    const unmount = () => {
      if (inst.isVisible) later.hide()
      inst.pendingMount = false
      inst.mountToken += 1
      if (!inst.isMounted) return
      window.removeEventListener('scroll', onScrollOrResize, true)
      window.removeEventListener('resize', onScrollOrResize)
      if (container.parentNode) container.parentNode.removeChild(container)
      inst.isMounted = false
    }

    const onDocumentPress = (event: any) => {
      if (currentInput.isTouch)
        if (inst.didTouchMove || event.type === 'mousedown') return

      const actualTarget =
        (event.composedPath && event.composedPath()[0]) || event.target
      if (inst.props.interactive && container.contains(actualTarget)) return
      const node = getReference()
      if (node && node.contains(actualTarget)) {
        if (currentInput.isTouch) return
        if (inst.isVisible && inst.props.trigger.indexOf('click') >= 0) return
      }
      if (inst.props.hideOnClick === true) {
        clearDelayTimeouts()
        later.hide()
        inst.didHideDueToDocumentMouseDown = true
        timers.setTimeout(() => {
          inst.didHideDueToDocumentMouseDown = false
        })
        if (!inst.isMounted) later.removeDocumentPress()
      }
    }
    const onTouchMove = () => {
      inst.didTouchMove = true
    }
    const onTouchStart = () => {
      inst.didTouchMove = false
    }
    const addDocumentPress = () => {
      const doc = getDocument()
      doc.addEventListener('mousedown', onDocumentPress, true)
      doc.addEventListener('touchend', onDocumentPress, TOUCH_OPTIONS)
      doc.addEventListener('touchstart', onTouchStart, TOUCH_OPTIONS)
      doc.addEventListener('touchmove', onTouchMove, TOUCH_OPTIONS)
    }
    const removeDocumentPress = () => {
      const doc = getDocument()
      doc.removeEventListener('mousedown', onDocumentPress, true)
      doc.removeEventListener('touchend', onDocumentPress, TOUCH_OPTIONS)
      doc.removeEventListener('touchstart', onTouchStart, TOUCH_OPTIONS)
      doc.removeEventListener('touchmove', onTouchMove, TOUCH_OPTIONS)
    }

    const isCursorOutsideInteractiveBorder = (event: any) => {
      if (!inst.placement) return true
      const rect = container.getBoundingClientRect()
      const base = inst.placement.split('-')[0]
      const topDistance = base === 'bottom' ? distanceOf('top').y : 0
      const bottomDistance = base === 'top' ? distanceOf('bottom').y : 0
      const leftDistance = base === 'right' ? distanceOf('left').x : 0
      const rightDistance = base === 'left' ? distanceOf('right').x : 0
      const { clientX, clientY } = event
      return (
        rect.top - clientY + topDistance > INTERACTIVE_BORDER ||
        clientY - rect.bottom - bottomDistance > INTERACTIVE_BORDER ||
        rect.left - clientX + leftDistance > INTERACTIVE_BORDER ||
        clientX - rect.right - rightDistance > INTERACTIVE_BORDER
      )
    }
    const onMouseMove = (event: any) => {
      const { target } = event
      const node = getReference()
      const isCursorOverReferenceOrPopper =
        (node && node.contains(target)) || container.contains(target)
      if (event.type === 'mousemove' && isCursorOverReferenceOrPopper) return
      if (isCursorOutsideInteractiveBorder(event)) {
        later.cleanupInteractiveMouseListeners()
        later.scheduleHide(event)
      }
    }
    const cleanupInteractiveMouseListeners = () => {
      getDocument().removeEventListener('mousemove', onMouseMove)
      inst.mouseMoveListeners = inst.mouseMoveListeners.filter(
        (listener: any) => listener !== onMouseMove
      )
    }
    const hideWithInteractivity = (event: any) => {
      getDocument().addEventListener('mousemove', onMouseMove)
      if (inst.mouseMoveListeners.indexOf(onMouseMove) < 0)
        inst.mouseMoveListeners.push(onMouseMove)
      onMouseMove(event)
    }

    const isEventListenerStopped = (event: any) =>
      currentInput.isTouch ? event.type.indexOf('touch') >= 0 : false
    const isMouseEvent = (event: any) => event.type.indexOf('mouse') === 0

    const show = () => {
      if (inst.isVisible || inst.isDestroyed) return
      const node = getReference()
      if (!node || node.hasAttribute('disabled')) return
      inst.isVisible = true
      handleStyles()
      addDocumentPress()
      if (!inst.isMounted) container.style.transition = 'none'
      mount()
    }

    const hide = () => {
      if (!inst.isVisible || inst.isDestroyed) return
      inst.isVisible = false
      inst.isVisibleFromClick = false
      cleanupInteractiveMouseListeners()
      removeDocumentPress()
      handleStyles(true)
      handleAriaContentAttribute()
      handleAriaExpandedAttribute()
      unmount()
    }

    const scheduleShow = () => {
      clearDelayTimeouts()
      addDocumentPress()
      const showDelayMs = getDelay(true)
      if (showDelayMs)
        inst.showTimeout = timers.setTimeout(() => show(), showDelayMs)
      else show()
    }

    const scheduleHide = (event: any) => {
      clearDelayTimeouts()
      if (!inst.isVisible) {
        removeDocumentPress()
        return
      }
      if (
        inst.props.trigger.indexOf('mouseenter') >= 0 &&
        inst.props.trigger.indexOf('click') >= 0 &&
        ['mouseleave', 'mousemove'].indexOf(event.type) >= 0 &&
        inst.isVisibleFromClick
      )
        return
      const hideDelayMs = getDelay(false)
      if (hideDelayMs) {
        inst.hideTimeout = timers.setTimeout(() => {
          if (inst.isVisible) hide()
        }, hideDelayMs)
      } else inst.hideFrame = requestAnimationFrame(() => hide())
    }

    const onTrigger = (event: any) => {
      if (
        inst.isDestroyed ||
        isEventListenerStopped(event) ||
        inst.didHideDueToDocumentMouseDown
      )
        return
      const wasFocused =
        inst.lastTriggerEvent && inst.lastTriggerEvent.type === 'focus'
      inst.lastTriggerEvent = event
      handleAriaExpandedAttribute()
      if (!inst.isVisible && isMouseEvent(event))
        inst.mouseMoveListeners.forEach((listener: any) => listener(event))
      let shouldScheduleClickHide = false
      if (
        event.type === 'click' &&
        (inst.props.trigger.indexOf('mouseenter') < 0 ||
          inst.isVisibleFromClick) &&
        inst.props.hideOnClick !== false &&
        inst.isVisible
      )
        shouldScheduleClickHide = true
      else scheduleShow()
      if (event.type === 'click')
        inst.isVisibleFromClick = !shouldScheduleClickHide
      if (shouldScheduleClickHide && !wasFocused) scheduleHide(event)
    }

    const onMouseLeave = (event: any) => {
      if (
        isEventListenerStopped(event) ||
        (inst.props.trigger.indexOf('click') >= 0 && inst.isVisibleFromClick)
      )
        return
      if (inst.props.interactive) {
        hideWithInteractivity(event)
        return
      }
      scheduleHide(event)
    }

    const onBlurOrFocusOut = (event: any) => {
      if (
        inst.props.trigger.indexOf('focusin') < 0 &&
        event.target !== getReference()
      )
        return
      if (
        inst.props.interactive &&
        event.relatedTarget &&
        container.contains(event.relatedTarget)
      )
        return
      scheduleHide(event)
    }

    // Tippy's listener of the event, then the caller's handler (Tippy's
    // listeners are the reference's own, so they run before the caller's)
    const intercept =
      (name: string, handler: any) =>
      (e: any, ...args: any[]) => {
        const event = {
          type: e.type,
          target: e.target,
          currentTarget: e.currentTarget,
          relatedTarget: e.relatedTarget,
          clientX: e.clientX,
          clientY: e.clientY,
        }
        const { trigger: t } = inst.props
        const onFocusTrigger =
          t.indexOf('focusin') >= 0 ||
          (t.indexOf('focus') >= 0 && e.target === e.currentTarget)
        if (name === 'onMouseEnter' && t.indexOf('mouseenter') >= 0)
          onTrigger(event)
        else if (name === 'onMouseLeave' && t.indexOf('mouseenter') >= 0)
          onMouseLeave(event)
        else if (name === 'onFocus' && onFocusTrigger) onTrigger(event)
        else if (name === 'onBlur' && t.match(/focus/)) onBlurOrFocusOut(event)
        else if (name === 'onClick' && t.indexOf('click') >= 0) onTrigger(event)
        return handler ? handler(e, ...args) : undefined
      }

    // the hideOnBlur plugin: focus leaving the root
    const onPopperFocusOut = (event: any) => {
      if (
        inst.props.hideOnBlur &&
        event.relatedTarget &&
        !container.contains(event.relatedTarget)
      )
        hide()
    }

    // an interactive root keeps a delayed hide from happening while the
    // pointer is on it, and watches the pointer when it leaves
    const onPopperMouseEnter = () => {
      if (inst.props.interactive && inst.isVisible) clearDelayTimeouts()
    }
    const onPopperMouseLeave = () => {
      if (
        inst.props.interactive &&
        inst.props.trigger.indexOf('mouseenter') >= 0
      )
        getDocument().addEventListener('mousemove', onMouseMove)
    }

    const create = () => {
      bindGlobalEventListeners()
      idCounter += 1
      container.setAttribute('data-tippy-root', '')
      container.id = `tippy-${idCounter}`
      inst.isDestroyed = false
      const node = getReference()
      if (node) {
        inst.hasAriaExpanded = node.hasAttribute('aria-expanded')
        references.set(node, inst)
      }
      handleAriaExpandedAttribute()
      handleStyles()
      container.addEventListener('focusout', onPopperFocusOut)
      container.addEventListener('mouseenter', onPopperMouseEnter)
      container.addEventListener('mouseleave', onPopperMouseLeave)
    }

    const destroy = () => {
      if (inst.isDestroyed) return
      clearDelayTimeouts()
      unmount()
      container.removeEventListener('focusout', onPopperFocusOut)
      container.removeEventListener('mouseenter', onPopperMouseEnter)
      container.removeEventListener('mouseleave', onPopperMouseLeave)
      const node = getReference()
      if (node) references.delete(node)
      inst.isDestroyed = true
    }

    Object.assign(later, {
      hide,
      removeDocumentPress,
      cleanupInteractiveMouseListeners,
      scheduleHide,
    })

    inst.api = {
      create,
      destroy,
      show,
      hide,
      update,
      mount,
      intercept,
    }
  }
  const { api } = inst

  // CREATE: once, and again when the reference's type changes (as Tippy's
  // instance is created again)
  const childType = isValidElement(children) ? children.type : undefined
  useIsomorphicLayoutEffect(() => {
    api.create()
    if (visible) api.show()
    return () => api.destroy()
  }, [childType])

  // UPDATE: on every later render, the root is placed again and `visible`
  // applied
  useIsomorphicLayoutEffect(() => {
    if (inst.renders === 1) {
      inst.renders += 1
      return
    }
    if (inst.pendingMount && inst.isVisible) api.mount()
    api.update()
    if (controlled) {
      if (visible) api.show()
      else api.hide()
    }
  })

  const actions = String(mergedTrigger)
    .split(' ')
    .map((t) => ANTD_ACTIONS[t])
    .filter(Boolean)

  const box = (
    <Card
      className={classNames.use(popoverClassNames.content, className)}
      data-placement={boxPlacement}
    >
      {content}
    </Card>
  )

  const reference = isValidElement(children) ? (
    <Reference
      element={children}
      intercept={api.intercept}
      {...Object.fromEntries(
        REFERENCE_EVENTS.filter((name) => (children as any).props[name]).map(
          (name) => [name, (children as any).props[name]]
        )
      )}
      ref={inst.setReference}
    />
  ) : (
    children
  )

  return (
    // Wrapper needed for accessibility (as in the design)
    <Tag>
      <AntPopover
        content={box}
        // antd's own open state stays false: Tippy's (above) shows and hides
        // the design's root, and antd's trigger does no alignment, watching
        // or resize observing (ResizeObserver, which the old browsers of
        // .browserslistrc and jsdom lack)
        open={false}
        // the interactive defaults, explicit (80 §3)
        trigger={actions}
        // no hide on a press outside (Tippy's document press does that)
        hideAction={actions.filter((action) => action !== 'click')}
        mouseEnterDelay={showDelay / 1000}
        mouseLeaveDelay={hideDelay / 1000}
        focusDelay={0}
        blurDelay={0}
        arrow={false}
        placement={ANTD_PLACEMENTS[placement] || 'top'}
        autoAdjustOverflow={false}
        getPopupContainer={() => container}
        forceRender={rendered}
        destroyOnHidden={false}
        motion={{ motionName: '' }}
        styles={{
          root: ROOT_STYLE,
          container: WRAPPER_STYLE,
          content: WRAPPER_STYLE,
        }}
      >
        {reference}
      </AntPopover>
    </Tag>
  )
}

Popover.displayName = 'Popover'

export default Popover
