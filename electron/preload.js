const { contextBridge, ipcRenderer } = require('electron')
const { RESOURCE_DIAGNOSTICS_CHANNEL } = require('./ipc/resourceDiagnosticsIpc')

contextBridge.exposeInMainWorld('coreExtractionAPI', {
  diagnoseResources: () => ipcRenderer.invoke(RESOURCE_DIAGNOSTICS_CHANNEL)
})
