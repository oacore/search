import HEADER_ACTIONS from './actions'

const reducer = (
  state: any,
  { type, payload }: { type: string; payload?: any }
) => {
  switch (type) {
    case HEADER_ACTIONS.CONFIGURE_SEARCH_BAR:
      return {
        ...state,
        searchBar: {
          ...(state?.searchBar ?? {}),
          ...payload,
        },
      }
    case HEADER_ACTIONS.DISABLE_SEARCH_BAR:
      return {
        ...state,
        searchBar: null,
      }

    default:
      return state
  }
}

export default reducer
