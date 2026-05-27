const test = require('node:test')
const assert = require('node:assert/strict')

const {
  DBPATH_AUTO_DETECT_CHANNEL,
  DBPATH_SCAN_WXIDS_CHANNEL,
  DBPATH_SELECT_ROOT_CHANNEL,
  registerDbPathIpc
} = require('../electron/ipc/dbPathIpc')

test('registerDbPathIpc registers dbpath:autoDetect and dbpath:scanWxids', async () => {
  const handlers = new Map()
  const ipcMain = {
    handle(channel, handler) {
      handlers.set(channel, handler)
    }
  }

  registerDbPathIpc(ipcMain, {
    autoDetect() {
      return { success: true, data: { rootPath: 'E:/auto/xwechat_files' } }
    },
    scan(rootPath) {
      return { success: true, data: { rootPath, accounts: [] } }
    },
    selectRoot() {
      return { success: true, data: { rootPath: 'E:/manual/xwechat_files' } }
    }
  })

  assert.equal(handlers.has(DBPATH_AUTO_DETECT_CHANNEL), true)
  assert.equal(handlers.has(DBPATH_SCAN_WXIDS_CHANNEL), true)
  assert.equal(handlers.has(DBPATH_SELECT_ROOT_CHANNEL), true)

  const autoDetectPayload = await handlers.get(DBPATH_AUTO_DETECT_CHANNEL)()
  assert.deepEqual(autoDetectPayload, {
    success: true,
    data: { rootPath: 'E:/auto/xwechat_files' }
  })

  const scanPayload = await handlers.get(DBPATH_SCAN_WXIDS_CHANNEL)(null, 'E:/manual/xwechat_files')
  assert.deepEqual(scanPayload, {
    success: true,
    data: { rootPath: 'E:/manual/xwechat_files', accounts: [] }
  })
})
