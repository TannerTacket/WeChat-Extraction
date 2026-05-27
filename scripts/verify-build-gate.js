const fs = require('node:fs')
const path = require('node:path')

function fail(message) {
  console.error(`VERIFY_BUILD_GATE_FAILED: ${message}`)
  process.exit(1)
}

const projectRoot = path.resolve(__dirname, '..')
const unpackedDir = path.join(projectRoot, 'release', 'win-unpacked')
const resourcesRoot = path.join(unpackedDir, 'resources', 'resources')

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

console.log(`EXE_OK: ${path.join(unpackedDir, exe.name)}`)
console.log(`RESOURCES_OK: ${resourcesRoot}`)
