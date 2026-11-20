// DU-07 TextField, Form and its statics on antd Form and Input (7.2.DU-07),
// as @oacore/design src/elements/forms/index.js (bbc35a0) exports them:
// Form with Control, Label, Group and Addon, and TextField. A route that
// renders a TextField only imports ./text-field, and a control group outside
// a form imports ./parts, so antd's Form stays out of their chunks.
import FormRoot from './form'
import { Addon, Control, Group, Label } from './parts'
import TextField from './text-field'

const Form: any = Object.assign(FormRoot, {
  Control,
  Label,
  Group,
  Addon,
})

export { TextField }
export default Form
