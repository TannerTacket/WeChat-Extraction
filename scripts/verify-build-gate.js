const fs = require('node:fs')
const path = require('node:path')

function fail(message) {
  console.error(`VERIFY_BUILD_GATE_FAILED: ${message}`)
  process.exit(1)
}

function requireFile(fullPath) {
  if (!fs.existsSync(fullPath)) {
    fail(`missing file: ${fullPath}`)
  }
}

const projectRoot = path.resolve(__dirname, '..')
const unpackedDir = path.join(projectRoot, 'release', 'win-unpacked')
const resourcesRoot = path.join(unpackedDir, 'resources', 'resources')

const requiredResourceFiles = [
  'key/win32/x64/wx_key.dll',
  'wcdb/win32/x64/wcdb_api.dll',
  'wcdb/win32/x64/WCDB.dll',
  'wcdb/win32/x64/SDL2.dll',
  'runtime/win32/msvcp140.dll',
  'runtime/win32/vcruntime140.dll'
]

const requiredAppRootRuntimeFiles = [
  'msvcp140.dll',
  'vcruntime140.dll'
]

if (!fs.existsSync(unpackedDir)) {
  fail(`missing directory: ${unpackedDir}`)
}

const entries = fs.readdirSync(unpackedDir, { withFileTypes: true })
const exe = entries.find((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.exe'))
if (!exe) {
  fail(`no executable found under: ${unpackedDir}`)
}

if (!fs.existsSync(resourcesRoot)) {
  fail(`missing extraResources root: ${resourcesRoot}`)
}

for (const relativePath of requiredResourceFiles) {
  requireFile(path.join(resourcesRoot, relativePath))
}

for (const fileName of requiredAppRootRuntimeFiles) {
  requireFile(path.join(unpackedDir, fileName))
}

console.log(`EXE_OK: ${path.join(unpackedDir, exe.name)}`)
console.log(`RESOURCES_OK: ${resourcesRoot}`)
console.log('NATIVE_DLLS_OK: all required DLL files are present in win-unpacked output')
