// The server build's antd-modal.tsx (utils/server-stubs.js): the Modal unit
// renders antd only after mount, inside the design portal, so the server
// never renders it and does not load antd's Modal (T-611 heap)
const ServerAntdModal = () => null

export default ServerAntdModal
