// DU-09, ported from @oacore/design src/hooks/use-outside-click.js (bbc35a0;
// no vendor/CHANGES.md row): the search bar's outside-click hook
import { useEffect } from 'react'

const useOutsideClick = (ref: any, closeElement: () => void) => {
  function handleClickOutside(event: MouseEvent) {
    if (ref.current && !ref.current.contains(event.target)) closeElement()
  }
  // eslint-disable-next-line consistent-return
  useEffect(() => {
    if (typeof window !== 'undefined') {
      document.addEventListener('mousedown', handleClickOutside)
      return () => {
        document.removeEventListener('mousedown', handleClickOutside)
      }
    }
  }, [])
}

export default useOutsideClick
