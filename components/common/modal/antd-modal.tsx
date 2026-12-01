// antd's Modal for the client (the server build replaces this module with
// antd-modal.server.tsx: the unit renders antd only after mount, inside the
// design portal, so the server never renders it and does not load it, T-611).
// `antd/es/modal/Modal` is the component without the static methods (confirm,
// info, useModal; 80 §1 forbids them) of `antd/es/modal`.
// antd renders inline (getContainer={false}). @rc-component/portal still
// appends its unused default container (an empty <div>) to <body> while
// inline, unless an enclosing portal takes the append: the order context
// below takes it and drops it, so <body> stays as the design's.
import React from 'react'
import Modal from 'antd/es/modal/Modal'
// @rc-component/portal comes with antd (the context of the module antd's
// dialog imports)
// eslint-disable-next-line import/no-extraneous-dependencies
import OrderContext from '@rc-component/portal/es/Context'

const dropAppend = () => {}

const AntdModal = (props: any) => (
  <OrderContext.Provider value={dropAppend}>
    <Modal {...props} />
  </OrderContext.Provider>
)

export default AntdModal
