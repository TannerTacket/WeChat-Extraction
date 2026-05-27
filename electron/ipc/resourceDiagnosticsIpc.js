const { runResourceDiagnostics } = require('../services/resourceDiagnostics')

const RESOURCE_DIAGNOSTICS_CHANNEL = 'resources:diagnose'

function registerResourceDiagnosticsIpc(ipcMain, dependencies = {}) {
  if (!ipcMain || typeof ipcMain.handle !== 'function') {
    throw new Error('ipcMain.handle is required')
  }

  const diagnose = typeof dependencies.diagnose === 'function'
    ? dependencies.diagnose
    : () => runResourceDiagnostics({
        isPackaged: Boolean(dependencies.isPackaged),
        processResourcesPath: dependencies.processResourcesPath,
        appPath: dependencies.appPath,
        cwd: dependencies.cwd
      })

  ipcMain.handle(RESOURCE_DIAGNOSTICS_CHANNEL, async () => diagnose())
}

module.exports = {
  RESOURCE_DIAGNOSTICS_CHANNEL,
  registerResourceDiagnosticsIpc
}
