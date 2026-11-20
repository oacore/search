// DU-07 Form on antd Form (7.2.DU-07), restyled to the design:
// @oacore/design src/elements/forms/form.jsx (bbc35a0). antd's Form, with
// its form instance (Form.useForm) and contexts, renders the <form> through
// its `component`: the element carries antd's class tokens, less antd's hash
// class, to which every antd rule is scoped (antd's Form rules are not in the
// app CSS and the runtime injects none: styles/antd-extract/units.js, paths
// only), and less its css-var classes, whose sheets would set antd's token
// custom properties on the form and every element in it (the caller's
// content, which is no part of the unit), and the design's props in the
// caller's order (the class names at the caller's class name, or last). The
// submit and reset handlers are the caller's, called by the browser's events
// as in the design: antd's own
// (preventDefault, stopPropagation, then its asynchronous onFinish after the
// validation of its items) are not attached, so a submit reaches the caller
// in the same event, the same handlers see it bubble, and nothing is
// validated (the design form has no rules; noValidate and the other form
// attributes are the caller's).
import React, { forwardRef, useRef } from 'react'
import AntForm from 'antd/es/form/Form'
import useForm from 'antd/es/form/hooks/useForm'
import useToken from 'antd/es/theme/useToken'

const setRef = (ref: any, node: any) => {
  if (typeof ref === 'function') ref(node)
  else if (ref) ref.current = node
}

// antd's form component: the design's <form> with antd's class names
const DesignForm = forwardRef(
  ({ design, className: antdClassName, children }: any, antdRef) => {
    const { props, ref, hashId } = design
    const tokens = antdClassName
      .split(' ')
      .filter(
        (token: string) =>
          token && token !== hashId && !token.startsWith('css-var')
      )
      .join(' ')
    const own: any = {}
    Object.keys(props).forEach((key) => {
      if (key !== 'children') own[key] = props[key]
    })
    // a class name object (a classNames instance) stays an object, a new one
    // on each render, as in the design
    own.className =
      typeof props.className == 'object' && props.className
        ? { toString: () => tokens }
        : tokens
    // one ref callback for the element's life, as the design's ref
    const refs = useRef<any>(null)
    if (!refs.current) {
      refs.current = {
        callback: (node: any) => {
          setRef(refs.current.antd, node)
          setRef(refs.current.design, node)
        },
      }
    }
    refs.current.antd = antdRef
    refs.current.design = ref
    return (
      <form ref={refs.current.callback} {...own}>
        {children}
      </form>
    )
  }
)

DesignForm.displayName = 'DesignForm'

const Form = forwardRef(({ children, ...restProps }: any, ref) => {
  const [, , hashId] = useToken()
  const [form] = useForm()
  return (
    <AntForm
      // the interactive defaults, explicit (80 §3): no validation trigger,
      // no scroll to an error, no onFinish (the caller's onSubmit runs, as in
      // the design), the fields' values kept, not disabled, horizontal
      // layout, no required mark or colon
      form={form}
      component={DesignForm}
      validateTrigger={[]}
      scrollToFirstError={false}
      preserve
      clearOnDestroy={false}
      disabled={false}
      layout="horizontal"
      requiredMark={false}
      colon={false}
      className={
        restProps.className == null ? undefined : String(restProps.className)
      }
      {...({ design: { props: restProps, ref, hashId } } as any)}
    >
      {children}
    </AntForm>
  )
})

Form.displayName = 'Form'

export default Form
