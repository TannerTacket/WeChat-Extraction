const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs')
const os = require('node:os')

const { runResourceDiagnostics, REQUIRED_RESOURCE_RELATIVE_PATHS } = require('../electron/services/resourceDiagnostics')
const { registerResourceDiagnosticsIpc, RESOURCE_DIAGNOSTICS_CHANNEL } = require('../electron/ipc/resourceDiagnosticsIpc')

const EXPECTED_REQUIRED_RESOURCES = [
  'key/win32/x64/wx_key.dll',
  'wcdb/win32/x64/wcdb_api.dll',
  'wcdb/win32/x64/WCDB.dll',
  'wcdb/win32/x64/SDL2.dll',
  'runtime/win32/msvcp140.dll',
  'runtime/win32/vcruntime140.dll'
]

function createTempResourceTree(options = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wce-resource-test-'))
  const resourcesRoot = path.join(root, 'resources')
  for (const rel of REQUIRED_RESOURCE_RELATIVE_PATHS) {
    if (options.skip && options.skip.includes(rel)) continue
    const fullPath = path.join(resourcesRoot, rel)
    fs.mkdirSync(path.dirname(fullPath), { recursive: true })
    fs.writeFileSync(fullPath, '')
  }
  return { root, resourcesRoot }
}

test('uses packaged resource root: process.resourcesPath/resources', () => {
  const { root, resourcesRoot } = createTempResourceTree()
  const result = runResourceDiagnostics({
    isPackaged: true,
    processResourcesPath: root,
    platform: 'win32',
    arch: 'x64'
  })

  assert.equal(result.success, true)
  assert.equal(result.resourcesRoot, resourcesRoot)
  assert.equal(result.checked.length, REQUIRED_RESOURCE_RELATIVE_PATHS.length)
})

test('checks exactly the required native resource files for ISSUE-02', () => {
  assert.deepEqual(REQUIRED_RESOURCE_RELATIVE_PATHS, EXPECTED_REQUIRED_RESOURCES)
})

test('returns unified error structure when a required resource is missing', () => {
  const missingRel = 'runtime/win32/vcruntime140.dll'
  const { root } = createTempResourceTree({ skip: [missingRel] })

  const result = runResourceDiagnostics({
    isPackaged: true,
    processResourcesPath: root,
    platform: 'win32',
    arch: 'x64'
  })

  assert.equal(result.success, false)
  assert.equal(typeof result.code, 'string')
  assert.equal(typeof result.message, 'string')
  assert.equal(typeof result.detail, 'string')
  assert.match(result.detail, /vcruntime140\.dll/)
})

test('returns E_KEY_DLL_MISSING when wx_key.dll is missing', () => {
  const missingRel = 'key/win32/x64/wx_key.dll'
  const { root } = createTempResourceTree({ skip: [missingRel] })
  const result = runResourceDiagnostics({ isPackaged: true, processResourcesPath: root })

  assert.equal(result.success, false)
  assert.equal(result.code, 'E_KEY_DLL_MISSING')
  assert.equal(result.message, `Missing required resource: ${missingRel}`)
})

test('returns E_WCDB_DLL_MISSING when wcdb dll files are missing', () => {
  const wcdbFiles = [
    'wcdb/win32/x64/wcdb_api.dll',
    'wcdb/win32/x64/WCDB.dll',
    'wcdb/win32/x64/SDL2.dll'
  ]

  for (const missingRel of wcdbFiles) {
    const { root } = createTempResourceTree({ skip: [missingRel] })
    const result = runResourceDiagnostics({ isPackaged: true, processResourcesPath: root })

    assert.equal(result.success, false)
    assert.equal(result.code, 'E_WCDB_DLL_MISSING')
    assert.equal(result.message, `Missing required resource: ${missingRel}`)
  }
})

test('returns E_RUNTIME_DLL_MISSING when runtime dll files are missing', () => {
  const runtimeFiles = [
    'runtime/win32/msvcp140.dll',
    'runtime/win32/vcruntime140.dll'
  ]

  for (const missingRel of runtimeFiles) {
    const { root } = createTempResourceTree({ skip: [missingRel] })
    const result = runResourceDiagnostics({ isPackaged: true, processResourcesPath: root })

    assert.equal(result.success, false)
    assert.equal(result.code, 'E_RUNTIME_DLL_MISSING')
    assert.equal(result.message, `Missing required resource: ${missingRel}`)
  }
})

test('registers minimal IPC channel for resource diagnostics', async () => {
  const handlers = new Map()
  const ipcMain = {
    handle(channel, handler) {
      handlers.set(channel, handler)
    }
  }

  registerResourceDiagnosticsIpc(ipcMain, {
    diagnose() {
      return { success: false, code: 'E_TEST', message: 'test message', detail: 'test detail' }
    }
  })

  assert.equal(handlers.has(RESOURCE_DIAGNOSTICS_CHANNEL), true)
  const payload = await handlers.get(RESOURCE_DIAGNOSTICS_CHANNEL)()
  assert.deepEqual(payload, {
    success: false,
    code: 'E_TEST',
    message: 'test message',
    detail: 'test detail'
  })
})
