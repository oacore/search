// DU-07 TextField on antd Input (7.2.DU-07), restyled to the design:
// @oacore/design src/elements/forms/text-field.jsx (bbc35a0). The control is
// the DU-07 Form.Control, antd's Input with the design's element (./control).
// The design owns the rest: the group, the floating label after the control,
// the helper and the status icons (the owned Icon, or the DU-21 spinner for
// progress), in the design's order, with the design's class names (the forms
// CSS beside this file); the touched class after the first blur. antd's
// Form.Item is not rendered: its grid row, label column (with antd's tooltip)
// and error list would draw boxes the design does not have, and bring
// @rc-component/trigger and antd's motion into the form routes. The TextField
// gives antd's Input the design's status as Form.Item does, through antd's
// form item input context (error, success, or validating for progress).
import React, { forwardRef, useMemo, useState } from 'react'
import { FormItemInputContext } from 'antd/es/form/context'

import Addon from './addon'
import Control from './control'
import Group from './group'
import Label from './label'

import * as classNames from 'components/common/class-names/namespace'
import Icon from 'components/common/icon'
import ProgressSpinner from 'components/common/progress-spinner'

// the package's CSS-module names (forms/text-field.css)
const textFieldClassNames = {
  helper: 'text-field-helper-2vqOg',
  small: 'text-field-small-3whyF',
  large: 'text-field-large-245JZ',
  pure: 'text-field-pure-mkoEg',
  success: 'text-field-success-1OCQF',
  error: 'text-field-error-1Ow1I',
  touched: 'text-field-touched-2sKii',
}

// the design's variants as antd's form item status
const STATUS: any = {
  error: 'error',
  success: 'success',
  progress: 'validating',
}

const Status = ({ value, variant, progress, ...restProps }: any) => (
  <Addon {...restProps}>
    {typeof value == 'string' ? (
      <Icon src={value} aria-hidden />
    ) : (
      (
        {
          valid: <Icon src="#check" aria-hidden />,
          success: <Icon src="#check" aria-hidden />,
          invalid: <Icon src="#alert-circle-outline" aria-hidden />,
          error: <Icon src="#alert-circle-outline" aria-hidden />,
          progress: <ProgressSpinner value={progress} />,
        } as any
      )[variant]
    )}
  </Addon>
)

Status.displayName = 'Status'

const TextField = forwardRef(
  (
    {
      children,
      id,
      className,
      label,
      helper,
      statusIcon,
      progress,
      variant = 'normal',
      size = 'normal',
      tag = 'div',
      placeholder = variant === 'pure' ? label : undefined,
      ...inputProps
    }: any,
    ref
  ) => {
    const controlId = [id, 'control'].join('-')
    const [isTouched, setIsTouched] = useState(false)
    const status = STATUS[variant] || ''
    const itemContext = useMemo(
      () => ({
        status,
        hasFeedback: false,
        feedbackIcon: null,
        isFormItemInput: true,
      }),
      [status]
    )

    return (
      <FormItemInputContext.Provider value={itemContext as any}>
        <Group
          id={id}
          className={classNames
            .use({
              [variant]: !['normal'].includes(variant),
              [size]: size !== 'default',
              touched: isTouched,
            })
            .from(textFieldClassNames)
            .join(className)}
          tag={tag}
        >
          {statusIcon != null && (
            <Status value={statusIcon} variant={variant} progress={progress} />
          )}
          <Control
            ref={ref}
            id={controlId}
            className={classNames.use(isTouched && textFieldClassNames.touched)}
            onBlur={() => !isTouched && setIsTouched(true)}
            aria-invalid={variant === 'error'}
            aria-describedby={`${id}-message`}
            placeholder={placeholder}
            focus={['error', 'success', 'focus'].includes(variant)}
            {...inputProps}
          />
          {children}
          <span id={`${id}-helper`} className={textFieldClassNames.helper}>
            {helper}
          </span>
          <Label htmlFor={controlId}>{label}</Label>
        </Group>
      </FormItemInputContext.Provider>
    )
  }
)

TextField.displayName = 'TextField'

export default TextField
