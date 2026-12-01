// DU-01 classNames, the namespace shape (`import * as classNames`; was
// `classNames` of @oacore/design `lib/utils`): use, from and default, the
// same functions as the statics of the default class
import ClassNames from './index'

export const { use, from } = ClassNames
export default ClassNames
