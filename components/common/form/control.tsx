// DU-07 Form.Control on antd Input (7.2.DU-07), restyled to the design:
// @oacore/design src/elements/forms/control.jsx (bbc35a0). antd's Input
// computes the control: its render function and those of the elements it
// renders (@rc-component/input's Input and BaseInput) are called here, so
// their hooks are this component's, in the same order on every render, and
// their input element takes the design's attributes before React renders
// it. The element keeps antd's change, focus, blur, key and composition
// handlers (which call the caller's; the caller's onChange is called after
// antd's with the browser's event) and antd's class tokens, less its
// css-var classes, whose sheets would set antd's token custom properties on
// the element (as the form, ./form), and less antd's
// hash class, to which every antd rule is scoped: antd's Input rules are not
// in the app CSS and the runtime injects none (styles/antd-extract/units.js,
// paths only), so no antd rule reaches the element and the frozen design CSS
// draws it, in every browser of .browserslistrc. As in the design:
// - the tag is the caller's type for select and textarea, an input otherwise;
//   an input has the caller's type only (antd's default is type="text");
// - the caller's value and defaultValue as given (antd's input is always
//   controlled), the caller's props in the design's order, the children;
// - the design's control class, and its focus class with `focus` or a value;
// - the ref is the element (antd's is an object of methods). antd's own
//   input ref is not attached: with it, antd removes the value attribute of a
//   password input after each focus, blur and change.
// The class name is a new object on each render of the caller, as in the
// design, so React sets the class attribute again then. antd's focus state
// renders the control again on focus and blur; those renders (of an inner
// component, so the caller's render is told apart) return the element of
// the caller's last render, so React leaves the element as it is
// (the design's control does not render then).
import React, { forwardRef, useRef } from 'react'
import AntInput from 'antd/es/input/Input'
import useToken from 'antd/es/theme/useToken'

import * as classNames from 'components/common/class-names/namespace'

// the package's CSS-module names (the forms CSS beside this file)
const controlClassNames = {
  control: 'styles-control-12Pze',
  focus: 'styles-focus-29vz3',
}

// antd's Input render function
const renderAntInput = (AntInput as any).render

// an element's props without its ref, and the render function of its type
const propsOf = (props: any) => {
  const own: any = {}
  Object.keys(props).forEach((key) => {
    if (key !== 'ref') own[key] = props[key]
  })
  return own
}
const renderOf = (element: any) => (element.type as any).render

const setRef = (ref: any, node: any) => {
  if (typeof ref === 'function') ref(node)
  else if (ref) ref.current = node
}

const HANDLERS = [
  'onChange',
  'onFocus',
  'onBlur',
  'onKeyDown',
  'onKeyUp',
  'onCompositionStart',
  'onCompositionEnd',
]

// the control of one render of the caller (`spec`: its props and ref, a new
// object on each render of the caller, the same on antd's own state renders)
const AntdControl = ({ spec }: any) => {
  const { props, ref } = spec
  const {
    type: controlType,
    children,
    className,
    focus,
    value,
    ...htmlProps
  } = props
  const [, , hashId] = useToken()
  const Tag = ['select', 'textarea'].includes(controlType)
    ? controlType
    : 'input'
  const type = Tag === 'input' ? controlType : undefined
  const designClassName = classNames
    .use(controlClassNames.control, (focus || value) && controlClassNames.focus)
    .join(className)
    .toString()

  // the caller's onChange is not given to antd: antd would pass it a copy of
  // the event whose target is a detached clone of the element; the element's
  // onChange below runs antd's change handler, then the caller's with the
  // browser's event, as the design does
  const handlers: any = {}
  HANDLERS.forEach((name) => {
    if (name !== 'onChange') handlers[name] = htmlProps[name]
  })
  const antInput = renderAntInput(
    {
      // the interactive defaults, explicit (80 §3): no clear button, no
      // prefix, suffix or count, no Enter handler, antd's outlined variant at
      // the default size, no status of its own (the TextField gives antd the
      // design's status through the form item context)
      allowClear: false,
      prefix: undefined,
      suffix: undefined,
      showCount: false,
      onPressEnter: undefined,
      variant: 'outlined',
      size: undefined,
      status: undefined,
      type: Tag === 'input' ? type : undefined,
      disabled: htmlProps.disabled,
      className: designClassName,
      ...handlers,
    },
    null
  )
  // antd's input ref (antInput.props.ref) is left out: see above
  const rcInput = renderOf(antInput)(propsOf(antInput.props), null)
  const input = renderOf(rcInput)(propsOf(rcInput.props), rcInput.props.ref)
  const antd = input.props

  const tokens = antd.className
    .split(' ')
    .filter(
      (token: string) =>
        token && token !== hashId && !token.startsWith('css-var')
    )
    .join(' ')
  const inputRef = antd.ref
  const refs = useRef<any>(null)
  if (!refs.current) {
    refs.current = {
      callback: (node: any) => {
        setRef(inputRef, node)
        setRef(refs.current.ref, node)
      },
    }
  }
  refs.current.ref = ref

  // a render of antd's own state (focus, blur: the same `spec`) returns the
  // element of the caller's last render, so React does not update the
  // element (the design's control does not render then); a render of the
  // caller makes a new element with a new class object
  const last = refs.current.element
  if (last && refs.current.spec === spec && refs.current.tokens === tokens)
    return last

  const own: any = {}
  HANDLERS.forEach((name) => {
    own[name] = antd[name]
  })
  const onChangeOf = htmlProps.onChange
  own.onChange = (event: any) => {
    antd.onChange(event)
    if (onChangeOf) onChangeOf(event)
  }
  const element = React.createElement(
    Tag,
    {
      ref: refs.current.callback,
      type,
      value,
      className: classNames.use(tokens),
      ...htmlProps,
      ...own,
    },
    children
  )
  refs.current.spec = spec
  refs.current.tokens = tokens
  refs.current.element = element
  return element
}

const Control = forwardRef((props: any, ref) => (
  <AntdControl spec={{ props, ref }} />
))

Control.displayName = 'FormControl'

export default Control
