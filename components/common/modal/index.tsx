// DU-06 Modal and its statics on antd Modal (7.2.DU-06), restyled to the
// design: @oacore/design src/modules/modal (bbc35a0, with the CS-R19-8 change
// of the vendored copy). The design's structure stays around and inside
// antd: the design portal (#modal-root, one microtask after mount), the
// overlay root, react-focus-lock (returnFocus) and the overlay with the
// handlers and the rest props. antd's Modal (`antd/es/modal/Modal`, antd's
// own prefix) renders inline in the overlay (getContainer={false}) and holds
// the design's dialog: antd's root, wrapper, panel, container and body are
// `display: contents` wrappers (inline semantic styles), so the box tree is
// the design's. The panel's role="dialog", aria-modal and tabindex go when
// antd attaches it (the plan's attach-time attribute patch, records/7.0.md
// §7): the dialog of the accessibility tree is the design's element, with the
// rest props (aria-label or aria-labelledby, id: duplicated on the overlay
// and the dialog, Q-068, Q-085). As the wrappers hold only the absolute
// dialog, the browsers of .browserslistrc without `display: contents` lay
// them out as empty static blocks inside the overlay: the same boxes.
// antd's Modal rules never reach the page (styles/antd-extract/units.js lists
// its paths only, so the runtime injects none and the CSS holds none); the
// frozen design CSS next to this file draws the overlay, the dialog and the
// statics.
// Design behaviour kept:
// - mounted = open (no `open` prop);
// - Esc (a keydown inside the overlay, so only with the focus inside) and a
//   click on the overlay outside the dialog call the onClose of the render in
//   which `hideManually` last changed (the design's callbacks are keyed on
//   hideManually only); the X button calls the current onClose;
//   `hideManually` = no Esc, no overlay click, no X;
// - body overflow hidden while mounted, `unset` after;
// - z-index 1030 (the design CSS on the overlay root; antd's z-index context
//   gets the same value);
// - focus: react-focus-lock as in the design (first tabbable, focus return).
// The antd props with an interactive default are set explicitly (80 §3):
// keyboard, closable (and closeIcon), the mask with its `closable` (antd 6's
// name of maskClosable, whose old prop logs a deprecation warning in
// development), focusable (no trap, no focus return of antd's), scrollLock,
// centered, footer, title, loading, motion (none), forceRender and
// destroyOnHidden. The X is the DU-03 Button with the owned Icon.
import React, { useCallback, useEffect, useRef } from 'react'
// react-focus-lock comes with @oacore/design; 7.F declares it when the package
// leaves
// eslint-disable-next-line import/no-extraneous-dependencies
import FocusLock from 'react-focus-lock'

import AntdModal from './antd-modal'
import ModalPortal from './portal'

import Button from 'components/common/button'
import Icon from 'components/common/icon'
import * as classNames from 'components/common/class-names/namespace'

// the package's CSS-module names (modal.css)
const modalClassNames = {
  overlayRoot: 'modal-overlay-root-HYDcG',
  overlay: 'modal-overlay-1Ki3X',
  title: 'modal-title-2gcDL',
  footer: 'modal-footer-3rxbf',
  content: 'modal-content-3Y4Xs',
  modal: 'modal-modal-210sN',
  closeButton: 'modal-close-button-1qkbz',
}

// antd's elements around the dialog: no box
const CONTENTS = { display: 'contents' }
const SEMANTIC_STYLES = { root: CONTENTS, container: CONTENTS, body: CONTENTS }
const WRAP_PROPS = { style: CONTENTS }
const MASK = { enabled: false, blur: false, closable: false }
const FOCUSABLE = { trap: false, focusTriggerAfterClose: false }

// rc-dialog's panel, a wrapper here: its dialog attributes go (only those it
// has, so a later call writes nothing)
const unpanel = (el: HTMLElement | null) => {
  if (!el) return
  if (el.hasAttribute('role')) el.removeAttribute('role')
  if (el.hasAttribute('aria-modal')) el.removeAttribute('aria-modal')
  if (el.hasAttribute('tabindex')) el.removeAttribute('tabindex')
}

const Modal = ({
  children,
  onClose,
  className,
  hideManually = false,
  ...restProps
}: any) => {
  const modalRef = useRef<HTMLElement | null>(null)
  // keyed on hideManually only, as in the design (first-render onClose)
  const handleKeyDown = useCallback(
    (event: any) => {
      if (hideManually || !onClose) return
      if (event.key === 'Escape' || event.key === 'Esc' || event.keyCode === 27)
        onClose(event)
    },
    [hideManually]
  )
  const handleClick = useCallback(
    (event: any) => {
      if (hideManually || !onClose) return
      if (
        (modalRef.current && modalRef.current.contains(event.target)) ||
        // If the click is on the scrollbar we don't want to close the modal.
        event.pageX > event.target.ownerDocument.documentElement.offsetWidth ||
        event.pageY > event.target.ownerDocument.documentElement.offsetHeight
      )
        return
      onClose(event)
    },
    [hideManually]
  )
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [])

  const dialog = (
    <div
      ref={(ref) => {
        modalRef.current = ref
      }}
      role="dialog"
      className={classNames.use(modalClassNames.modal).join(className)}
      {...restProps}
    >
      {!hideManually && (
        <Button
          className={modalClassNames.closeButton}
          aria-label="Close"
          onClick={(event: any) => onClose(event)}
        >
          <Icon src="#window-close" />
        </Button>
      )}
      {children}
    </div>
  )
  // the design's overlay, a static element with the handlers
  const overlay = (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      className={modalClassNames.overlay}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      {...restProps}
    >
      <AntdModal
        open
        getContainer={false}
        zIndex={1030}
        keyboard={false}
        closable={false}
        closeIcon={null}
        mask={MASK}
        focusable={FOCUSABLE}
        scrollLock={false}
        centered={false}
        footer={null}
        title={null}
        loading={false}
        transitionName=""
        maskTransitionName=""
        forceRender={false}
        destroyOnHidden={false}
        width={null}
        panelRef={unpanel}
        style={CONTENTS}
        styles={SEMANTIC_STYLES}
        wrapProps={WRAP_PROPS}
      >
        {dialog}
      </AntdModal>
    </div>
  )

  return (
    <ModalPortal>
      <div className={modalClassNames.overlayRoot}>
        <FocusLock returnFocus>{overlay}</FocusLock>
      </div>
    </ModalPortal>
  )
}

const ModalTitle = ({
  children,
  className,
  tag: Tag = 'h1',
  ...restProps
}: any) => (
  <Tag
    className={classNames.use(modalClassNames.title).join(className)}
    {...restProps}
  >
    {children}
  </Tag>
)
ModalTitle.displayName = 'ModalTitle'

const ModalContent = ({
  children,
  className,
  tag: Tag = 'div',
  ...passProps
}: any) => (
  <Tag
    className={classNames.use(modalClassNames.content).join(className)}
    {...passProps}
  >
    {children}
  </Tag>
)
ModalContent.displayName = 'ModalContent'

const ModalFooter = ({
  children,
  className,
  tag: Tag = 'footer',
  ...passProps
}: any) => (
  <Tag
    className={classNames.use(modalClassNames.footer).join(className)}
    {...passProps}
  >
    {children}
  </Tag>
)
ModalFooter.displayName = 'ModalFooter'

Modal.displayName = 'Modal'
Modal.Title = ModalTitle
Modal.Content = ModalContent
Modal.Footer = ModalFooter

export default Modal
