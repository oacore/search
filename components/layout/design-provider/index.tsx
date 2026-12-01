// DU-10 DesignProvider and the design context, ported from @oacore/design
// src/context.jsx (bbc35a0; no vendor/CHANGES.md row). One module instance
// serves the app's provider (main/index.tsx) and the ported header's
// useSearchBar (60 §8 trap 9). The function name and displayName are the
// lib's.
import React, { useReducer, useContext } from 'react'

import { headerInitialState, headerReducer } from '../header/context'

export const initialState = {
  header: headerInitialState,
}

export const DesignContext = React.createContext<any>(null)

const reducer = ({ header }: any, action: any) => ({
  header: headerReducer(header, action),
})

export const useDesignContext = ({ skipUninitializedWarning = false } = {}) => {
  const context = useContext(DesignContext)
  if (
    context === null &&
    process.env.NODE_ENV !== 'production' &&
    !skipUninitializedWarning
  ) {
    console.warn(
      `DesignContext hasn't been initialized yet.
       Please wrap your application with <DesignProvider /> component.`
    )
  }

  return context ?? [initialState, () => {}]
}

export const DesignProvider = ({ children }: { children: React.ReactNode }) => {
  const [state, dispatch] = useReducer(reducer, initialState)

  return (
    <DesignContext.Provider value={[state, dispatch]}>
      {children}
    </DesignContext.Provider>
  )
}
DesignProvider.displayName = 'DesignProvider'

export default DesignProvider
