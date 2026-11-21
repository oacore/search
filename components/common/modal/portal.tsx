// The design's modal portal, from @oacore/design src/modules/modal/portal.jsx
// (bbc35a0, with the CS-R19-8 change of the vendored copy): the modal renders
// into the persistent #modal-root <div> of <body> (created on the first
// open, never removed), one microtask after mount.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const ModalPortal = ({ children }: any) => {
  const ref = useRef<HTMLElement | null>(null)
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    const modalRoot =
      document.getElementById('modal-root') ??
      document.querySelector('body')!.appendChild(document.createElement('div'))
    modalRoot.id = 'modal-root'
    ref.current = modalRoot
    // React 19 renders this update before the microtask in which a closing
    // modal's focus lock returns the focus, so the next modal's lock would
    // record the removed button; one microtask later it records the returned
    // focus, as on React 17/18 (CS-R19-8)
    let active = true
    Promise.resolve().then(() => {
      if (active) setMounted(true)
    })
    return () => {
      active = false
    }
  }, [])
  return mounted ? createPortal(children, ref.current!) : null
}

export default ModalPortal
