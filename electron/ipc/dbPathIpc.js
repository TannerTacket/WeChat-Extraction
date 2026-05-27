const { autoDetectDataRoot, scanWxids } = require('../services/dbPathService')

const DBPATH_AUTO_DETECT_CHANNEL = 'dbpath:autoDetect'
const DBPATH_SCAN_WXIDS_CHANNEL = 'dbpath:scanWxids'
const DBPATH_SELECT_ROOT_CHANNEL = 'dbpath:selectRoot'

function selectRootDirectoryWithDialog(dialogApi) {
  if (!dialogApi || typeof dialogApi.showOpenDialog !== 'function') {
    return {
      success: false,
      code: 'E_INTERNAL',
      message: 'Directory selection dialog is unavailable'
    }
  }

  return dialogApi
    .showOpenDialog({
      properties: ['openDirectory']
    })
    .then((result) => {
      if (result.canceled || !Array.isArray(result.filePaths) || result.filePaths.length === 0) {
        return {
          success: false,
          code: 'E_DIALOG_CANCELLED',
          message: 'No Data Root directory selected'
        }
      }

      return {
        success: true,
        data: {
          rootPath: result.filePaths[0]
        }
      }
    })
}

function registerDbPathIpc(ipcMain, dependencies = {}) {
  if (!ipcMain || typeof ipcMain.handle !== 'function') {
    throw new Error('ipcMain.handle is required')
  }

  const autoDetect = typeof dependencies.autoDetect === 'function'
    ? dependencies.autoDetect
    : () => autoDetectDataRoot({
        candidateRoots: dependencies.candidateRoots,
        documentsPath: dependencies.documentsPath,
        userProfile: dependencies.userProfile,
        cwd: dependencies.cwd
      })

  const scan = typeof dependencies.scan === 'function'
    ? dependencies.scan
    : (rootPath) => scanWxids(rootPath)

  const selectRoot = typeof dependencies.selectRoot === 'function'
    ? dependencies.selectRoot
    : () => selectRootDirectoryWithDialog(dependencies.dialog)

  ipcMain.handle(DBPATH_AUTO_DETECT_CHANNEL, async () => autoDetect())
  ipcMain.handle(DBPATH_SCAN_WXIDS_CHANNEL, async (_event, rootPath) => scan(rootPath))
  ipcMain.handle(DBPATH_SELECT_ROOT_CHANNEL, async () => selectRoot())
}

module.exports = {
  DBPATH_AUTO_DETECT_CHANNEL,
  DBPATH_SCAN_WXIDS_CHANNEL,
  DBPATH_SELECT_ROOT_CHANNEL,
  registerDbPathIpc
}
