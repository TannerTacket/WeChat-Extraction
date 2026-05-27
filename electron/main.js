const path = require('node:path')
const { app, BrowserWindow } = require('electron')
const { registerResourceDiagnosticsIpc } = require('./ipc/resourceDiagnosticsIpc')

function createMainWindow() {
  const mainWindow = new BrowserWindow({
    width: 960,
    height: 700,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
}

app.whenReady().then(() => {
  registerResourceDiagnosticsIpc(require('electron').ipcMain, {
    isPackaged: app.isPackaged,
    processResourcesPath: process.resourcesPath,
    appPath: app.getAppPath(),
    cwd: process.cwd()
  })

  createMainWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
