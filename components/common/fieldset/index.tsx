// DU-15 Fieldset on antd Radio.Group (7.2.DU-15), restyled to the design:
// @oacore/design src/elements/fieldset/index.jsx (bbc35a0). antd's Radio.Group
// (`antd/es/radio/group`, antd's own prefix, button option type, solid) holds
// the selection: its render function is called here, as the DU-03 Button and
// the DU-04 Card call antd's, so its hooks (the controlled-state hook that
// holds the active value, the style hooks) are this component's, in the same
// order on every render. Its <div role="radiogroup"> is not rendered, nor
// are antd's radio buttons (<label> and <input type="radio">): they would
// change the ARIA tree, the focus order and the keyboard (the design's boxes
// are not focusable). The design's elements are rendered instead:
// - the <fieldset> with the design class and the caller's className, and its
//   <legend> with the title;
// - the boxes' <div>, with antd's group class tokens less the hash and
//   css-var classes, so that no antd sheet reaches it;
// - a DU-04 Card per item, outlined, with the design's box classes and the
//   active class on the group's value, holding the design's description with
//   the owned Icon (when `icon` is given) and the label.
// Behaviour as in the design: no item is active on the first render; after
// mount the group's value becomes items[0].value without calling onClick
// (and the effect throws on empty items, Q-068); a click calls onClick with
// the item's value, then sets the group's value (antd's group onChange,
// which sets its state and calls no onChange prop: none is given).
// The design draws it: antd's Radio rules are left out of the app CSS and the
// runtime injects none (styles/antd-extract/units.js, paths only); the
// fieldset CSS (./fieldset.css) and the DU-04 card CSS are its author styles,
// in every browser of .browserslistrc.
import React from 'react'
import RadioGroup from 'antd/es/radio/group'

import * as classNames from 'components/common/class-names/namespace'
import Card from 'components/common/card'
import Icon from 'components/common/icon'

// the package's CSS-module names (fieldset.css)
const fieldsetClassNames: any = {
  fieldset: 'fieldset-fieldset-2vQmh',
  title: 'fieldset-title-1yf3g',
  boxes: 'fieldset-boxes-3_sDQ',
  boxItem: 'fieldset-box-item-2sAPu',
  boxItemActive: 'fieldset-box-item-active-3j3M-',
  description: 'fieldset-description-ScE_H',
  icon: 'fieldset-icon-2Y8M1',
}

// antd's Radio.Group render function (React.memo of a forwardRef): called
// here, so that the selection is antd's while the elements are the design's
const renderAntRadioGroup = (RadioGroup as any).type.render

// antd's group class tokens kept on the boxes' element: the group's own
// (`ant-radio-group`, `-solid`), not the hash class and the css-var classes,
// whose sheets would match it
const isGroupToken = (token: string) => /^ant-radio-group(-|$)/.test(token)

const Fieldset: any = ({ className, items, icon, onClick, title }: any) => {
  const group = renderAntRadioGroup(
    {
      // the interactive defaults, explicit (80 §3): uncontrolled, no initial
      // value (the design's first render has no active box), button option
      // type, solid, default size, enabled, not a block, horizontal, no
      // onChange of its own
      defaultValue: undefined,
      value: undefined,
      optionType: 'button',
      buttonStyle: 'solid',
      size: undefined,
      disabled: false,
      block: false,
      orientation: 'horizontal',
      onChange: undefined,
    },
    null
  )
  const { value: activeBox, onChange: setActiveBox } =
    group.props.children.props.value
  const select = (value: any) => setActiveBox({ target: { value } })

  React.useEffect(() => {
    select(items[0].value)
  }, [])

  const onHandleClick = (value: any) => {
    onClick(value)
    select(value)
  }

  const boxesClassName = [fieldsetClassNames.boxes]
    .concat(group.props.className.split(' ').filter(isGroupToken))
    .join(' ')

  return (
    <fieldset
      className={classNames.use(fieldsetClassNames.fieldset).join(className)}
    >
      <legend className={fieldsetClassNames.title}>{title}</legend>
      <div className={boxesClassName}>
        {items.map(({ label, id, value }: any) => (
          <Card
            variant="outlined"
            className={classNames.use(fieldsetClassNames.boxItem, {
              [fieldsetClassNames.boxItemActive]: activeBox === value,
            })}
            key={id}
            onClick={() => onHandleClick(value)}
          >
            <Card.Description className={fieldsetClassNames.description}>
              {icon && <Icon src={icon} className={fieldsetClassNames.icon} />}
              <span>{label}</span>
            </Card.Description>
          </Card>
        ))}
      </div>
    </fieldset>
  )
}

Fieldset.displayName = 'Fieldset'

export default Fieldset
