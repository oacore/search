// DU-08, ported from @oacore/design src/modules/select/hooks/use-input.js
// (bbc35a0) with vendor/CHANGES.md row CS-R19-7: the value sync and the
// onInput report run as layout effects
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useCallback,
} from 'react'

type InputData = {
  value?: any
  id?: any
  customValue?: any
  [key: string]: any
}

interface UseInputOptions {
  onInput: (data: InputData) => void
  onChange: (data: InputData) => void
  changeOnBlur: boolean
}

const useInput = (
  value: any,
  { onInput, onChange, changeOnBlur }: UseInputOptions
) => {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isInitialised, setIsInitialised] = useState(false)
  const inputEventType = useRef<string | null | undefined>(null)
  const [inputData, changeInputData] = useState<InputData>({ value })
  const [isInputFocused, setIsInputFocusedInternal] = useState<boolean | null>(
    null
  )

  // React 19 runs a state update made in a passive effect in a later task,
  // so a fast second keystroke could land between onInput and the parent's
  // echo of the value, which then reverted the input. Layout effects keep the
  // React 17/18 order: the echo arrives before the next event (CS-R19-7).
  useLayoutEffect(() => {
    if (value !== inputData.value) changeInputData({ value })
  }, [value])

  useLayoutEffect(() => {
    onInput(inputData)
  }, [inputData.value])

  useEffect(() => {
    if (!isInitialised) {
      setIsInitialised(true)
      return
    }

    if (!isInputFocused) {
      if (changeOnBlur || (!changeOnBlur && inputEventType.current !== 'blur'))
        onChange(inputData)
      // hide cursor from input field
      inputRef.current!.blur()
      if (inputData.customValue) inputRef.current!.focus()
    }
  }, [isInputFocused])

  const setIsInputFocused = useCallback(
    (isInputFocusedInner: boolean, event?: { type?: string }) => {
      inputEventType.current = event?.type
      setIsInputFocusedInternal(isInputFocusedInner)
    },
    [isInputFocused]
  )

  return [
    inputRef,
    inputData,
    changeInputData,
    isInputFocused,
    setIsInputFocused,
  ] as const
}

export default useInput
