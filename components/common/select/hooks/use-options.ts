// DU-08, ported from @oacore/design src/modules/select/hooks/use-options.js
// (bbc35a0; no vendor/CHANGES.md row): only SelectOption children (by
// displayName) become options
import React, { useState, useRef } from 'react'

type OptionData = {
  value?: any
  id?: any
  customValue?: any
}

interface UseOptionsParams {
  selectId: string
  setIsInputFocused: (
    isInputFocused: boolean,
    event?: { type?: string }
  ) => void
  setInputData: (data: OptionData & { [key: string]: any }) => void
}

type BlurEventLike = {
  type?: string
  relatedTarget: (EventTarget & { dataset?: DOMStringMap }) | null
}

const useOptions = (
  children: React.ReactNode,
  { selectId, setIsInputFocused, setInputData }: UseOptionsParams
) => {
  const selectMenuRef = useRef<HTMLUListElement>(null)
  const [activeOption, setActiveOption] = useState<OptionData | null>(null)
  // keep track on which element is currently clicked with onMouseDown event
  const [clickedElement, setClickedElement] = useState<any>(null)

  const changeActiveOption = (
    option: OptionData,
    { hide }: { hide: boolean } = { hide: true }
  ) => {
    setInputData({
      value: option.value,
      id: option.id,
      customValue: option.customValue,
    })
    setActiveOption(option)
    if (hide) {
      setIsInputFocused(false)
      setActiveOption(null)
    }

    if (option.customValue) {
      setActiveOption(null)
      setInputData({ ...option, value: '' })
    }
  }

  const options =
    (React.Children.toArray(children) as any[])
      .filter((child) => child.type.displayName === 'SelectOption')
      .map((element) => {
        const overrideProps = {
          'id': `suggestion-result-${selectId}-${element.props.id}`,
          'value': element.props.value,
          'data-select-id': element.props.id,
          'onMouseDown': () => {
            // Firefox and Safari have relatedTarget null.
            // Therefore we cannot use onClick event
            // since it's not getting fired
            // because onBlur input listener cause rerender.
            setClickedElement(element.props.id)
          },
          'onMouseUp': (event: React.MouseEvent) => {
            if (clickedElement === element.props.id) {
              changeActiveOption({
                value: element.props.value,
                id: element.props.id,
                customValue: element.props?.customValue || false,
              })
            }

            setClickedElement(null)
            event.stopPropagation()
          },
          'selected': element.props.id === activeOption?.id,
        }

        return React.cloneElement(element, {
          ...element.props,
          ...overrideProps,
        })
      }) || []

  const handleInputKeyEvent = (event: React.KeyboardEvent) => {
    let pos =
      options.findIndex(
        (s) => s.props['data-select-id'] === activeOption?.id
      ) || options.length

    let direction = 1
    let suggestion: any = {}

    switch (event.key) {
      case 'Esc': // IE/Edge specific value
      case 'Escape':
        setIsInputFocused(false)
        break

      case 'Enter':
        event.preventDefault()
        event.stopPropagation()
        setIsInputFocused(false)
        break

      case 'Up': // IE/Edge specific value
      case 'ArrowUp':
      case 'Down': // IE/Edge specific value
      case 'ArrowDown':
        event.preventDefault()
        event.stopPropagation()
        if (options.length === 0) return

        if (activeOption == null) {
          // eslint-disable-next-line prefer-destructuring
          suggestion = options[0]
          changeActiveOption(
            {
              value: suggestion.props.value,
              id: suggestion.props['data-select-id'],
            },
            { hide: false }
          )
        } else {
          direction = ['ArrowDown', 'Down'].includes(event.key) ? 1 : -1
          pos = (pos + direction) % options.length
          suggestion = options[pos]
          changeActiveOption(
            {
              value: suggestion.props.value,
              id: suggestion.props['data-select-id'],
            },
            { hide: false }
          )
        }

        selectMenuRef
          .current!.querySelector(
            `#suggestion-result-${selectId}-${suggestion.props['data-select-id']}`
          )!
          .scrollIntoView(false)
        break
      default:
    }
  }

  const handleInputBlurEvent = (
    event: BlurEventLike,
    setVisibleAppendTextIcon: (visible: boolean) => void
  ) => {
    // check if onBlur happen within select
    const { relatedTarget: el } = event
    if (!el) {
      setClickedElement(null)
      setIsInputFocused(false, event)
      setVisibleAppendTextIcon(false)
    }

    if (
      clickedElement === null &&
      !(el && el.dataset!.selectId === clickedElement)
    )
      setIsInputFocused(false, event)
  }

  return [
    selectMenuRef,
    options,
    activeOption,
    setClickedElement,
    handleInputKeyEvent,
    handleInputBlurEvent,
  ] as const
}

export default useOptions
