// prop-types comes with @oacore/design; 7.F declares it when the package leaves
// eslint-disable-next-line import/no-extraneous-dependencies
import PropTypes from 'prop-types'
import React, { useEffect, useState, useCallback, useRef, memo } from 'react'

import AdvancedSearch from './advanced-search'
import canUseDOM from './can-use-dom'
import { selectClassNames } from './class-names'
import useInput from './hooks/use-input'
import useOptions from './hooks/use-options'

import * as classNames from 'components/common/class-names/namespace'
import Icon from 'components/common/icon'
import Button from 'components/common/button'
import * as Form from 'components/common/form/parts'

const Select: any = memo(
  ({
    id,
    value,
    onInput,
    onChange,
    className,
    children,
    label,
    selectMenuClassName = '',
    variant = 'normal',
    placeholder = variant === 'pure' ? label : undefined,
    changeOnBlur = true,
    prependIcon = null,
    prependIconClassName = '',
    clearButton = true,
    clearButtonClassName = '',
    clearOnFocus = false,
    tag: Tag = 'div',
    appendText,
    useAdvancedSearch,
    ...restInputProps
  }: any) => {
    // custom select hooks
    const [
      inputRef,
      inputData,
      setInputData,
      isInputFocused,
      setIsInputFocused,
    ] = useInput(value, {
      onInput,
      onChange,
      changeOnBlur,
    })
    const [
      selectMenuRef,
      options,
      activeOption,
      setClickedElement,
      handleInputKeyEvent,
      handleInputBlurEvent,
    ] = useOptions(children, {
      selectId: id,
      setIsInputFocused,
      setInputData,
    })

    const [visibleAdvancedMenu, setVisibleAdvancedMenu] = useState(false)
    const [visibleAppendTextIcon, setVisibleAppendTextIcon] = useState(false)

    const advancedTextRef = useRef(null)

    const handleMouseUp = useCallback((event) => {
      // detect if click was made outside of select
      // if so hide suggestion menu
      if (
        inputRef.current?.contains(event.target) ||
        selectMenuRef.current?.contains(event.target)
      )
        return

      if (isInputFocused) {
        // reset keyboard position in option menu
        setClickedElement(null)
        setIsInputFocused(false)
      }
    }, [])

    const onToggleVisibleAdvancedMenu = () => {
      setVisibleAdvancedMenu(!visibleAdvancedMenu)
    }

    // attach event listeners
    useEffect(() => {
      window.addEventListener('mouseup', handleMouseUp)
      return () => window.removeEventListener('mouseup', handleMouseUp)
    }, [])
    return (
      <>
        <Tag
          className={classNames
            .use(
              selectClassNames.selectWrapper,
              isInputFocused && selectClassNames.focused
            )
            .join(className)}
        >
          <div className="sr-only" aria-live="assertive">
            {canUseDOM &&
            options.length &&
            document.activeElement === inputRef.current
              ? `${options.length} suggestions found, to navigate use up and down arrows`
              : ''}
          </div>
          <Form.Group
            tag="div"
            className={variant === 'pure' ? selectClassNames.pure : ''}
          >
            {prependIcon && (
              <Form.Addon
                place="prepend"
                className={classNames
                  .use(selectClassNames.prependIcon)
                  .join(prependIconClassName)}
              >
                <Icon src={prependIcon} />
              </Form.Addon>
            )}
            {appendText && (
              <Form.Addon
                className={classNames.use(selectClassNames.appendText)}
                onClick={onToggleVisibleAdvancedMenu}
              >
                <p role="presentation">{appendText}</p>
              </Form.Addon>
            )}
            {clearButton && (
              <Form.Addon
                place="append"
                className={selectClassNames.appendIcon}
              >
                <Button
                  className={classNames
                    .use(
                      selectClassNames.clearOutButton,
                      inputData.value && selectClassNames.show
                    )
                    .join(clearButtonClassName)}
                  onClick={() => {
                    setInputData({ value: '' })
                    inputRef.current.focus()
                  }}
                  type="button"
                >
                  <Icon src="#window-close" />
                </Button>
              </Form.Addon>
            )}
            {appendText && visibleAppendTextIcon && (
              <Form.Addon
                ref={advancedTextRef}
                place="append"
                className={classNames.use(
                  selectClassNames.appendIcon,
                  selectClassNames.infoAppend
                )}
              >
                <Button
                  className={classNames
                    .use(
                      selectClassNames.infoAppendButton,
                      selectClassNames.show
                    )
                    .join(clearButtonClassName)}
                  type="button"
                  onClick={onToggleVisibleAdvancedMenu}
                >
                  <Icon src="#information-outline" />
                </Button>
              </Form.Addon>
            )}
            <Form.Control
              ref={inputRef}
              id={`select-${id}`}
              type="text"
              placeholder={placeholder}
              autoComplete="off"
              role="combobox"
              aria-expanded={Boolean(options.length)}
              aria-owns="suggestion-results"
              aria-autocomplete="both"
              aria-controls={`suggestion-results-${id}`}
              aria-activedescendant={
                activeOption?.id
                  ? `suggestion-result-${id}-${activeOption.id}`
                  : undefined
              }
              value={inputData.value}
              onFocus={() => {
                setIsInputFocused(true)
                setClickedElement(advancedTextRef)

                if (clearOnFocus) setInputData({ value: '' })
                if (useAdvancedSearch) setVisibleAppendTextIcon(true)
              }}
              onBlur={(event) => {
                if (inputData.value === '') setInputData({ value: '' })
                handleInputBlurEvent(event, setVisibleAppendTextIcon)
              }}
              onKeyDown={handleInputKeyEvent}
              onChange={(event) => {
                if (inputData.value === event.target.value) return
                setInputData({ value: event.target.value })
              }}
              {...restInputProps}
            />
            <Form.Label htmlFor={`select-${id}`}>{label}</Form.Label>
          </Form.Group>
          <ul
            id={`suggestion-results-${id}`}
            className={classNames
              .use(selectClassNames.selectMenu, {
                [selectClassNames.show]:
                  isInputFocused && !inputData.customValue,
              })
              .join(selectMenuClassName)}
            role="listbox"
            ref={selectMenuRef}
          >
            {options}
          </ul>
        </Tag>
        {useAdvancedSearch && (
          <AdvancedSearch
            isVisible={visibleAdvancedMenu}
            setSearchValue={onInput}
            inputRef={inputRef}
            onClose={() => {
              setVisibleAppendTextIcon(false)
              onToggleVisibleAdvancedMenu()
            }}
          />
        )}
      </>
    )
  }
)

// the defaults stay in the parameter pattern, as in the package
/* eslint-disable react/require-default-props */
Select.propTypes = {
  /**
   * An ID that will be used to link input and label. It's necessary for
   * accessibility.
   */
  id: PropTypes.string.isRequired,
  /* Label to show in input */
  label: PropTypes.string.isRequired,
  /* The current value shown in input field */
  value: PropTypes.string,
  /* Callback function called whenever input changes */
  onInput: PropTypes.func,
  /* Callback function called whenever input loses focus */
  onChange: PropTypes.func,
  /* Call onChange callback on blur event */
  changeOnBlur: PropTypes.bool,
  /* Custom classname applied on select wrapper */
  className: PropTypes.oneOfType([
    PropTypes.string,
    PropTypes.instanceOf(classNames.default),
  ]),
  /* Classname applied to select menu */
  selectMenuClassName: PropTypes.string,
  /* Icon to prepend before input */
  prependIcon: PropTypes.string,
  /* Classname applied to prepend icon */
  prependIconClassName: PropTypes.string,
  /* Indicates whether clear button is shown */
  clearButton: PropTypes.bool,
  /* Classname applied to clear button */
  clearButtonClassName: PropTypes.string,
  /* Indicates whether input should be clear onFocus */
  clearOnFocus: PropTypes.bool,
  /* Input's placeholder */
  placeholder: PropTypes.string,
  /* Append text */
  appendText: PropTypes.string,
  useAdvancedSearch: PropTypes.bool,
  /**
   * Helper variation. Affects label display.
   *
   * If variant is pure label is shown only when select is not focused
   */
  variant: PropTypes.oneOf(['normal', 'pure']),
}
/* eslint-enable react/require-default-props */

export default Select
