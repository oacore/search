// DU-01 classNames, ported from @oacore/design src/utils/class-names.js
// (bbc35a0; no vendor/CHANGES.md row). This module is the default shape (was
// `lib/utils/class-names`): the class with the statics use and from;
// ./namespace.ts is the namespace shape (was `classNames` of `lib/utils`).
// classnames 2.5.1 comes with @oacore/design; 7.F declares it when the
// package leaves
// eslint-disable-next-line import/no-extraneous-dependencies
import flattenClassList from 'classnames'
import VendoredClassNames from '@oacore/design/lib/utils/class-names'

const useModule = (className: any, module: any) => {
  if (typeof className != 'string') return className

  return className
    .split(' ')
    .map((name) =>
      Object.prototype.hasOwnProperty.call(module, name) ? module[name] : name
    )
    .join(' ')
}

// Until 7.F the vendored components keep their own copy and test
// `instanceof` against it in `use()` and `join()`: extending it lets these
// instances pass that test, so an instance given to a vendored component
// reads as before (an empty one adds nothing, not even a space). Every
// member below is the port's own; the vendored constructor only defines the
// same two fields first.
class ClassNames extends VendoredClassNames {
  [key: string]: any

  static [key: string]: any

  classList: any[] = []

  module: any = {}

  use(...classList: any[]) {
    const classNames = classList.map((c) => {
      if (c instanceof ClassNames) return c.toString()
      return c
    })

    this.classList.push(...classNames)
    return this
  }

  from(module: any) {
    Object.assign(this.module, module)
    return this
  }

  join(className: any) {
    if (className instanceof ClassNames) this.appendix = className.toString()
    else this.appendix = className
    return this
  }

  toString() {
    return [
      // a plain function, not a hook (the design source's name)
      // eslint-disable-next-line react-hooks/rules-of-hooks
      useModule(flattenClassList(this.classList), this.module),
      this.appendix,
    ]
      .filter((s) => s)
      .join(' ')
  }
}

const use = (...args: any[]) => new ClassNames().use(...args)
const from = (...args: [any]) => new ClassNames().from(...args)

ClassNames.use = use
ClassNames.from = from

export default ClassNames
