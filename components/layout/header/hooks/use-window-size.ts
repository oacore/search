// DU-09, ported from @oacore/design src/hooks/use-window-size.js (bbc35a0;
// no vendor/CHANGES.md row): the search bar's window-size hook
import React from 'react'

export default function useWindowSize() {
  const [windowSize, setWindowSize] = React.useState<{
    width: number | undefined
    height: number | undefined
  }>({
    width: undefined,
    height: undefined,
  })

  function changeWindowSize() {
    setWindowSize({ width: window.innerWidth, height: window.innerHeight })
  }

  // eslint-disable-next-line consistent-return
  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', changeWindowSize)

      changeWindowSize()
      return () => {
        window.removeEventListener('resize', changeWindowSize)
      }
    }
  }, [])

  return windowSize
}
