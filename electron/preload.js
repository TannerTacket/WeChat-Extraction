const { contextBridge, ipcRenderer } = require('electron')
const { RESOURCE_DIAGNOSTICS_CHANNEL } = require('./ipc/resourceDiagnosticsIpc')
const {
  DBPATH_AUTO_DETECT_CHANNEL,
  DBPATH_SCAN_WXIDS_CHANNEL,
  DBPATH_SELECT_ROOT_CHANNEL
} = require('./ipc/dbPathIpc')

contextBridge.exposeInMainWorld('coreExtractionAPI', {
  diagnoseResources: () => ipcRenderer.invoke(RESOURCE_DIAGNOSTICS_CHANNEL),
  autoDetectDataRoot: () => ipcRenderer.invoke(DBPATH_AUTO_DETECT_CHANNEL),
  scanWxids: (rootPath) => ipcRenderer.invoke(DBPATH_SCAN_WXIDS_CHANNEL, rootPath),
  selectDataRootDirectory: () => ipcRenderer.invoke(DBPATH_SELECT_ROOT_CHANNEL)
})
