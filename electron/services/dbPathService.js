const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const DATA_ROOT_BASENAME = 'xwechat_files'

function buildError(code, message, detail, data) {
  const payload = {
    success: false,
    code,
    message
  }
  if (typeof detail === 'string' && detail.length > 0) {
    payload.detail = detail
  }
  if (data && typeof data === 'object') {
    payload.data = data
  }
  return payload
}

function buildSuccess(data) {
  return {
    success: true,
    data
  }
}

function isDirectory(fullPath) {
  try {
    return fs.statSync(fullPath).isDirectory()
  } catch {
    return false
  }
}

function getDataRootCandidates(options = {}) {
  if (Array.isArray(options.candidateRoots) && options.candidateRoots.length > 0) {
    return options.candidateRoots
  }

  const userProfile = String(options.userProfile || process.env.USERPROFILE || os.homedir()).trim()
  const documentsPath = String(options.documentsPath || '').trim()
  const cwd = String(options.cwd || process.cwd()).trim()

  const candidates = [
    documentsPath ? path.join(documentsPath, DATA_ROOT_BASENAME) : '',
    userProfile ? path.join(userProfile, 'Documents', DATA_ROOT_BASENAME) : '',
    userProfile ? path.join(userProfile, 'Desktop', DATA_ROOT_BASENAME) : '',
    userProfile ? path.join(userProfile, DATA_ROOT_BASENAME) : '',
    cwd ? path.join(cwd, DATA_ROOT_BASENAME) : ''
  ]

  const extra = Array.isArray(options.extraCandidateRoots) ? options.extraCandidateRoots : []
  for (const item of extra) {
    candidates.push(item)
  }

  const normalized = candidates
    .map((item) => String(item || '').trim())
    .filter((item) => item.length > 0)
    .map((item) => path.resolve(item))

  return Array.from(new Set(normalized))
}

function autoDetectDataRoot(options = {}) {
  try {
    const candidates = getDataRootCandidates(options)
    const checkedCandidates = []

    for (const candidate of candidates) {
      const resolved = path.resolve(candidate)
      checkedCandidates.push(resolved)
      if (isDirectory(resolved)) {
        return buildSuccess({
          rootPath: resolved,
          checkedCandidates
        })
      }
    }

    return buildError(
      'E_PATH_NOT_FOUND',
      `Data Root (${DATA_ROOT_BASENAME}) was not found in known locations`,
      '',
      { checkedCandidates }
    )
  } catch (error) {
    return buildError(
      'E_INTERNAL',
      'Failed to auto-detect Data Root',
      error instanceof Error ? error.message : String(error)
    )
  }
}

function scanWxids(rootPath) {
  try {
    const normalizedPath = String(rootPath || '').trim()
    if (!normalizedPath) {
      return buildError('E_PATH_NOT_FOUND', 'Data Root path is required')
    }

    const resolvedRootPath = path.resolve(normalizedPath)

    if (!fs.existsSync(resolvedRootPath)) {
      return buildError(
        'E_PATH_NOT_FOUND',
        'Data Root path does not exist',
        resolvedRootPath
      )
    }

    if (!isDirectory(resolvedRootPath)) {
      return buildError(
        'E_PATH_NOT_DIRECTORY',
        'Data Root path is not a directory',
        resolvedRootPath
      )
    }

    const entries = fs.readdirSync(resolvedRootPath, { withFileTypes: true })
    const accounts = []

    for (const entry of entries) {
      if (!entry.isDirectory()) continue
      const accountPath = path.join(resolvedRootPath, entry.name)
      const dbStoragePath = path.join(accountPath, 'db_storage')
      if (!isDirectory(dbStoragePath)) continue

      accounts.push({
        accountId: entry.name,
        accountPath
      })
    }

    accounts.sort((a, b) => a.accountId.localeCompare(b.accountId))

    if (accounts.length === 0) {
      return buildError(
        'E_ACCOUNT_NOT_FOUND',
        'No account directory containing db_storage was found',
        resolvedRootPath
      )
    }

    return buildSuccess({
      rootPath: resolvedRootPath,
      accounts
    })
  } catch (error) {
    return buildError(
      'E_INTERNAL',
      'Failed to scan account directories',
      error instanceof Error ? error.message : String(error)
    )
  }
}

module.exports = {
  DATA_ROOT_BASENAME,
  autoDetectDataRoot,
  scanWxids,
  getDataRootCandidates
}
