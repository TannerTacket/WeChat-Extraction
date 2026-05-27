const path = require('node:path')
const fs = require('node:fs')

const PACKAGED_RESOURCE_SUBDIR = 'resources'

const REQUIRED_RESOURCE_RELATIVE_PATHS = [
  'key/win32/x64/wx_key.dll',
  'wcdb/win32/x64/wcdb_api.dll',
  'wcdb/win32/x64/WCDB.dll',
  'wcdb/win32/x64/SDL2.dll',
  'runtime/win32/msvcp140.dll',
  'runtime/win32/vcruntime140.dll'
]

function resolveResourceRoot(options = {}) {
  const isPackaged = options.isPackaged === true

  if (isPackaged) {
    const processResourcesPath = String(options.processResourcesPath || '').trim()
    if (!processResourcesPath) {
      throw new Error('processResourcesPath is required when isPackaged=true')
    }
    return path.join(processResourcesPath, PACKAGED_RESOURCE_SUBDIR)
  }

  const appPath = String(options.appPath || '').trim()
  if (appPath) return path.join(appPath, PACKAGED_RESOURCE_SUBDIR)

  const cwd = String(options.cwd || process.cwd())
  return path.join(cwd, PACKAGED_RESOURCE_SUBDIR)
}

function classifyMissingResourceCode(relativePath) {
  if (relativePath.startsWith('key/')) return 'E_KEY_DLL_MISSING'
  if (relativePath.startsWith('runtime/')) return 'E_RUNTIME_DLL_MISSING'
  if (relativePath.startsWith('wcdb/')) return 'E_WCDB_DLL_MISSING'
  return 'E_RESOURCE_MISSING'
}

function buildCheckedEntries(resourcesRoot) {
  return REQUIRED_RESOURCE_RELATIVE_PATHS.map((relativePath) => {
    const fullPath = path.join(resourcesRoot, relativePath)
    return {
      relativePath,
      fullPath,
      exists: fs.existsSync(fullPath)
    }
  })
}

function buildMissingResponse(missingResource, resourcesRoot, checked) {
  const code = classifyMissingResourceCode(missingResource.relativePath)
  return {
    success: false,
    code,
    message: `Missing required resource: ${missingResource.relativePath}`,
    detail: missingResource.fullPath,
    resourcesRoot,
    checked
  }
}

function runResourceDiagnostics(options = {}) {
  try {
    const resourcesRoot = resolveResourceRoot(options)
    const checked = buildCheckedEntries(resourcesRoot)
    const firstMissing = checked.find((item) => !item.exists)

    if (firstMissing) {
      return buildMissingResponse(firstMissing, resourcesRoot, checked)
    }

    return {
      success: true,
      resourcesRoot,
      checked
    }
  } catch (error) {
    return {
      success: false,
      code: 'E_INTERNAL',
      message: 'Failed to run resource diagnostics',
      detail: error instanceof Error ? error.message : String(error)
    }
  }
}

module.exports = {
  PACKAGED_RESOURCE_SUBDIR,
  REQUIRED_RESOURCE_RELATIVE_PATHS,
  resolveResourceRoot,
  runResourceDiagnostics,
  classifyMissingResourceCode
}
