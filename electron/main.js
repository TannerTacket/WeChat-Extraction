const path = require('node:path')
const { app, BrowserWindow, ipcMain, dialog } = require('electron')
const { registerResourceDiagnosticsIpc } = require('./ipc/resourceDiagnosticsIpc')
const { registerDbPathIpc } = require('./ipc/dbPathIpc')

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
  registerResourceDiagnosticsIpc(ipcMain, {
    isPackaged: app.isPackaged,
    processResourcesPath: process.resourcesPath,
    appPath: app.getAppPath(),
    cwd: process.cwd()
  })

  registerDbPathIpc(ipcMain, {
    dialog,
    documentsPath: app.getPath('documents'),
    userProfile: process.env.USERPROFILE,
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
