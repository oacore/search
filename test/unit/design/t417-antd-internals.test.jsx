// T-417 c5: the antd internals that the antd units call (7.2). The units call
// antd's render functions themselves, so that the hooks are theirs and the
// element takes the design's attributes, and read the elements those return:
// - DU-03 Button: antd's Button render function (components/common/button);
// - DU-04 Card: antd's Card.Grid render function (components/common/card);
// - DU-05 Link: antd's Typography renders its `component` with its class
//   names and ref (components/common/link);
// - DU-07 Form.Control: antd's Input render function, then those of the
//   elements it returns (@rc-component/input's Input, then BaseInput), and
//   BaseInput's <input> element (components/common/form/control.tsx);
// - DU-15 Fieldset: Radio.Group is a memo of a forwardRef, its render
//   function returns the group element whose child provides { value,
//   onChange } (components/common/fieldset).
// antd is pinned to an exact version; a bump must keep this file green, or the
// units are changed with it (a different wrapping, a conditional hook or a
// new provider would break the units' hook order or their reads at runtime).
import React from 'react'
import { renderToString } from 'react-dom/server'
import AntButton from 'antd/es/button/Button'
import CardGrid from 'antd/es/card/CardGrid'
import AntInput from 'antd/es/input/Input'
import RadioGroup from 'antd/es/radio/group'
import Typography from 'antd/es/typography/Typography'

const MEMO = Symbol.for('react.memo')
const FORWARD_REF = Symbol.for('react.forward_ref')

// calls `fn` during a render (the render functions call hooks) and returns its
// result
const duringRender = (fn) => {
  let result
  const Probe = () => {
    result = fn()
    return null
  }
  renderToString(<Probe />)
  return result
}

const tokensOf = (className) => String(className).split(' ')

describe('T-417 c5 antd internals of the antd units', () => {
  test('package.json pins antd to an exact version', () => {
    const { dependencies } = require('../../../package.json')
    expect(dependencies.antd).toMatch(/^\d+\.\d+\.\d+$/)
  })

  test('DU-03: antd Button is a forwardRef whose render in the text variant returns a <button> or <a> with ant-btn, onClick', () => {
    expect(AntButton.$$typeof).toBe(FORWARD_REF)
    expect(typeof AntButton.render).toBe('function')
    // the unit's text variant (antd's other variants wrap it in a Wave)
    const text = { color: 'default', variant: 'text', children: 'x' }
    const button = duringRender(() =>
      AntButton.render({ ...text, onClick: () => {} }, null)
    )
    expect(button.type).toBe('button')
    expect(tokensOf(button.props.className)).toContain('ant-btn')
    expect(typeof button.props.onClick).toBe('function')
    const link = duringRender(() =>
      AntButton.render({ ...text, href: '/a' }, null)
    )
    expect(link.type).toBe('a')
    expect(link.props.href).toBe('/a')
  })

  test('DU-04: antd Card.Grid is a forwardRef whose render returns a <div> with ant-card-grid', () => {
    expect(CardGrid.$$typeof).toBe(FORWARD_REF)
    expect(typeof CardGrid.render).toBe('function')
    const grid = duringRender(() =>
      CardGrid.render({ hoverable: false, className: 'c' }, null)
    )
    expect(grid.type).toBe('div')
    expect(tokensOf(grid.props.className)).toEqual(
      expect.arrayContaining(['ant-card-grid', 'c'])
    )
  })

  test('DU-05: antd Typography renders its component with its class names and ref', () => {
    const seen = {}
    const Component = React.forwardRef(({ className, ...props }, ref) => {
      seen.className = className
      seen.ref = ref
      seen.props = props
      return <a href={props.href}>x</a>
    })
    const ref = React.createRef()
    renderToString(
      <Typography
        ref={ref}
        component={Component}
        className="ant-typography-link c"
        href="/a"
      >
        x
      </Typography>
    )
    expect(tokensOf(seen.className)).toEqual(
      expect.arrayContaining(['ant-typography', 'ant-typography-link', 'c'])
    )
    expect(seen.ref).toBeTruthy()
    expect(seen.props.href).toBe('/a')
  })

  test('DU-07: antd Input render -> @rc-component/input Input render -> BaseInput render gives the <input> element with its handlers', () => {
    expect(AntInput.$$typeof).toBe(FORWARD_REF)
    expect(typeof AntInput.render).toBe('function')
    const propsOf = (props) => {
      const own = {}
      Object.keys(props).forEach((key) => {
        if (key !== 'ref') own[key] = props[key]
      })
      return own
    }
    const input = duringRender(() => {
      const antInput = AntInput.render(
        { allowClear: false, variant: 'outlined', type: 'text' },
        null
      )
      expect(typeof antInput.type.render).toBe('function')
      const rcInput = antInput.type.render(propsOf(antInput.props), null)
      expect(typeof rcInput.type.render).toBe('function')
      return rcInput.type.render(propsOf(rcInput.props), rcInput.props.ref)
    })
    expect(input.type).toBe('input')
    expect(tokensOf(input.props.className)).toContain('ant-input')
    ;['onChange', 'onFocus', 'onBlur', 'onKeyDown'].forEach((name) =>
      expect(typeof input.props[name]).toBe('function')
    )
  })

  test('DU-15: antd Radio.Group is memo(forwardRef); its group element provides { value, onChange } to its child', () => {
    expect(RadioGroup.$$typeof).toBe(MEMO)
    expect(RadioGroup.type.$$typeof).toBe(FORWARD_REF)
    expect(typeof RadioGroup.type.render).toBe('function')
    const group = duringRender(() =>
      RadioGroup.type.render(
        { optionType: 'button', buttonStyle: 'solid', disabled: false },
        null
      )
    )
    expect(tokensOf(group.props.className)).toEqual(
      expect.arrayContaining(['ant-radio-group', 'ant-radio-group-solid'])
    )
    const context = group.props.children.props.value
    expect(context).toEqual(
      expect.objectContaining({ onChange: expect.any(Function) })
    )
    expect('value' in context).toBe(true)
  })
})
