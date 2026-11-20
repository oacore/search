// DU-08 Select, ported from @oacore/design src/modules/select/ (bbc35a0) with
// vendor/CHANGES.md row CS-R19-7 (hooks/use-input.ts). Owned permanently
// (phase 7 notes: D9, option ii). Select and Option are memos of anonymous
// functions; Option's displayName is SelectOption, which the select uses to
// pick its options. Form's statics are the DU-07 antd unit's (7.2.DU-07; the
// control is antd's Input); Button is the DU-03 antd unit (7.2.DU-03); Icon
// and classNames are the ports.
// ./select.css and ./advanced-search.css are imported by
// styles/global/index.css at the places of the package's files
import Option from './option'
import Select from './select'

// the static is set on the imported component, as the lib's index does
const select: any = Select
select.Option = Option

export default Select as typeof Select & { Option: typeof Option }
export { Option as SelectOption }
