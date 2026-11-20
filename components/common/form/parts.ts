// DU-07 Form's statics (7.2.DU-07) without Form itself: a control group that
// is not in a form (the Select port, the copyable input) imports them as a
// namespace (`Form.Group`, `Form.Control`, ...), so antd's Form stays out of
// its chunks.
export { default as Addon } from './addon'
export { default as Control } from './control'
export { default as Group } from './group'
export { default as Label } from './label'
