const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')

const { autoDetectDataRoot, scanWxids } = require('../electron/services/dbPathService')

function createTempDir(prefix = 'wce-dbpath-test-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function createDir(fullPath) {
  fs.mkdirSync(fullPath, { recursive: true })
  return fullPath
}

test('autoDetectDataRoot returns first valid Data Root candidate', () => {
  const tempRoot = createTempDir()
  const notFound = path.join(tempRoot, 'missing-xwechat_files')
  const valid = createDir(path.join(tempRoot, 'xwechat_files'))

  const result = autoDetectDataRoot({
    candidateRoots: [notFound, valid]
  })

  assert.equal(result.success, true)
  assert.equal(result.data.rootPath, path.resolve(valid))
})

test('autoDetectDataRoot returns E_PATH_NOT_FOUND when no candidate exists', () => {
  const tempRoot = createTempDir()
  const result = autoDetectDataRoot({
    candidateRoots: [path.join(tempRoot, 'a'), path.join(tempRoot, 'b')]
  })

  assert.equal(result.success, false)
  assert.equal(result.code, 'E_PATH_NOT_FOUND')
  assert.equal(typeof result.message, 'string')
})

test('scanWxids detects account directories containing db_storage', () => {
  const dataRoot = createTempDir()
  const validAccount = createDir(path.join(dataRoot, 'wxid_valid'))
  createDir(path.join(validAccount, 'db_storage'))

  const result = scanWxids(dataRoot)

  assert.equal(result.success, true)
  assert.equal(result.data.accounts.length, 1)
  assert.equal(result.data.accounts[0].accountId, 'wxid_valid')
  assert.equal(result.data.accounts[0].accountPath, path.join(dataRoot, 'wxid_valid'))
})

test('scanWxids ignores child directories without db_storage', () => {
  const dataRoot = createTempDir()
  createDir(path.join(dataRoot, 'wxid_without_db_storage'))
  const validAccount = createDir(path.join(dataRoot, 'wxid_valid'))
  createDir(path.join(validAccount, 'db_storage'))

  const result = scanWxids(dataRoot)

  assert.equal(result.success, true)
  assert.equal(result.data.accounts.length, 1)
  assert.equal(result.data.accounts[0].accountId, 'wxid_valid')
})

test('scanWxids returns all valid account directories', () => {
  const dataRoot = createTempDir()
  const accountA = createDir(path.join(dataRoot, 'wxid_a'))
  const accountB = createDir(path.join(dataRoot, 'wxid_b'))
  createDir(path.join(accountA, 'db_storage'))
  createDir(path.join(accountB, 'db_storage'))

  const result = scanWxids(dataRoot)

  assert.equal(result.success, true)
  assert.deepEqual(
    result.data.accounts.map((item) => item.accountId),
    ['wxid_a', 'wxid_b']
  )
})

test('scanWxids returns E_ACCOUNT_NOT_FOUND for empty Data Root', () => {
  const dataRoot = createTempDir()
  const result = scanWxids(dataRoot)

  assert.equal(result.success, false)
  assert.equal(result.code, 'E_ACCOUNT_NOT_FOUND')
})

test('scanWxids returns E_PATH_NOT_FOUND for missing Data Root path', () => {
  const dataRoot = path.join(createTempDir(), 'missing-root')
  const result = scanWxids(dataRoot)

  assert.equal(result.success, false)
  assert.equal(result.code, 'E_PATH_NOT_FOUND')
})

test('scanWxids returns structured error for non-directory path', () => {
  const dataRoot = createTempDir()
  const filePath = path.join(dataRoot, 'not-a-directory.txt')
  fs.writeFileSync(filePath, 'file')

  const result = scanWxids(filePath)

  assert.equal(result.success, false)
  assert.equal(result.code, 'E_PATH_NOT_DIRECTORY')
  assert.equal(typeof result.message, 'string')
})
