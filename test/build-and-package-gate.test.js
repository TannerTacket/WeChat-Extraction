const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const packageJsonPath = path.resolve(__dirname, '../package.json')
const packageJsonRaw = fs.readFileSync(packageJsonPath, 'utf8').replace(/^\uFEFF/, '')
const packageJson = JSON.parse(packageJsonRaw)

test('package scripts include start/test/build-or-pack/dist', () => {
  const scripts = packageJson.scripts || {}

  assert.equal(typeof scripts.start, 'string')
  assert.equal(typeof scripts.test, 'string')
  assert.equal(scripts.start.includes('electron'), true)
  assert.equal(scripts.start.includes('ELECTRON_RUN_AS_NODE'), true)

  const hasBuild = typeof scripts.build === 'string'
  const hasPack = typeof scripts.pack === 'string'
  assert.equal(hasBuild || hasPack, true, 'either build or pack script is required')

  assert.equal(typeof scripts.dist, 'string')
  if (hasPack) {
    assert.equal(scripts.pack.includes('ELECTRON_RUN_AS_NODE'), true)
  }
  assert.equal(scripts.dist.includes('ELECTRON_RUN_AS_NODE'), true)
})

test('package devDependencies include electron and electron-builder', () => {
  const deps = packageJson.devDependencies || {}
  assert.equal(typeof deps.electron, 'string')
  assert.equal(typeof deps['electron-builder'], 'string')
})

test('electron-builder outputs win-unpacked under release', () => {
  const build = packageJson.build || {}
  assert.equal(build.directories?.output, 'release')

  const winConfig = build.win || {}
  const targets = Array.isArray(winConfig.target) ? winConfig.target : []
  assert.equal(targets.some((item) => item === 'dir' || item?.target === 'dir'), true)
})

test('electron-builder extraResources copies resources/ to resources/resources', () => {
  const build = packageJson.build || {}
  const extraResources = Array.isArray(build.extraResources) ? build.extraResources : []

  const match = extraResources.find((item) => item?.from === 'resources' && item?.to === 'resources')
  assert.equal(Boolean(match), true)
})

test('runtime DLL strategy keeps win.extraFiles copy to app root', () => {
  const build = packageJson.build || {}
  const winConfig = build.win || {}
  assert.equal(winConfig.signAndEditExecutable, false)

  const extraFiles = Array.isArray(winConfig.extraFiles) ? winConfig.extraFiles : []

  const runtimeRule = extraFiles.find((item) => item?.from === 'resources/runtime/win32' && item?.to === '.')
  assert.equal(Boolean(runtimeRule), true)

  const filter = Array.isArray(runtimeRule.filter) ? runtimeRule.filter : []
  assert.equal(filter.includes('msvcp140.dll'), true)
  assert.equal(filter.includes('vcruntime140.dll'), true)
})
