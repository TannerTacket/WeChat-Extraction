function buildInvokeErrorPayload(error) {
  return {
    success: false,
    code: 'E_INTERNAL',
    message: 'Failed to invoke diagnostics IPC',
    detail: String(error)
  }
}

function renderResult(outputElement, payload) {
  outputElement.textContent = JSON.stringify(payload, null, 2)
}

async function runResourceCheck({ api, outputElement }) {
  try {
    const result = await api.diagnoseResources()
    renderResult(outputElement, result)
    return result
  } catch (error) {
    const payload = buildInvokeErrorPayload(error)
    renderResult(outputElement, payload)
    return payload
  }
}

function attachResourceDiagnosticsUI({ api, checkButton, outputElement, autoRun = true }) {
  if (!api || typeof api.diagnoseResources !== 'function') {
    throw new Error('coreExtractionAPI.diagnoseResources is required')
  }
  if (!checkButton || typeof checkButton.addEventListener !== 'function') {
    throw new Error('check button is required')
  }
  if (!outputElement) {
    throw new Error('output element is required')
  }

  checkButton.addEventListener('click', () => {
    void runResourceCheck({ api, outputElement })
  })

  if (autoRun) {
    void runResourceCheck({ api, outputElement })
  }
}

function buildDbPathInvokeErrorPayload(error, action) {
  return {
    success: false,
    code: 'E_INTERNAL',
    message: `Failed to ${action}`,
    detail: String(error)
  }
}

function renderDbPathStatus(statusElement, payload) {
  statusElement.textContent = JSON.stringify(payload, null, 2)
}

function clearAccountList(accountListElement) {
  accountListElement.innerHTML = ''
  if (Array.isArray(accountListElement.children)) {
    accountListElement.children.length = 0
  }
}

function renderSelectedAccount(selectedAccountElement, account) {
  if (!account) {
    selectedAccountElement.textContent = '未选择账号目录'
    return
  }

  selectedAccountElement.textContent = `已选择账号目录：${account.accountId} (${account.accountPath})`
}

function createAccountItem(documentObject, account, onSelect) {
  const item = documentObject.createElement('div')
  item.className = 'list-item'
  item.dataset.accountId = account.accountId
  item.dataset.accountPath = account.accountPath
  item.textContent = `${account.accountId} | ${account.accountPath}`
  item.addEventListener('click', () => onSelect(account))
  item.addEventListener('change', () => onSelect(account))
  return item
}

function renderAccountList({ documentObject, accountListElement, accounts, onSelect }) {
  clearAccountList(accountListElement)

  if (!Array.isArray(accounts) || accounts.length === 0) {
    const emptyItem = documentObject.createElement('div')
    emptyItem.textContent = '未发现账号目录'
    accountListElement.appendChild(emptyItem)
    return
  }

  for (const account of accounts) {
    accountListElement.appendChild(createAccountItem(documentObject, account, onSelect))
  }
}

function setNextButtonDisabled(nextButton, isDisabled) {
  if (nextButton) {
    nextButton.disabled = Boolean(isDisabled)
  }
}

async function runAutoDetectDataRoot({ api, dataRootInput, dbpathStatus }) {
  try {
    const result = await api.autoDetectDataRoot()
    renderDbPathStatus(dbpathStatus, result)
    if (result.success && result.data && typeof result.data.rootPath === 'string') {
      dataRootInput.value = result.data.rootPath
    }
    return result
  } catch (error) {
    const payload = buildDbPathInvokeErrorPayload(error, 'auto-detect Data Root')
    renderDbPathStatus(dbpathStatus, payload)
    return payload
  }
}

async function runSelectDataRootDirectory({ api, dataRootInput, dbpathStatus }) {
  try {
    const result = await api.selectDataRootDirectory()
    renderDbPathStatus(dbpathStatus, result)
    if (result.success && result.data && typeof result.data.rootPath === 'string') {
      dataRootInput.value = result.data.rootPath
    }
    return result
  } catch (error) {
    const payload = buildDbPathInvokeErrorPayload(error, 'select Data Root directory')
    renderDbPathStatus(dbpathStatus, payload)
    return payload
  }
}

function buildMissingRootPathPayload() {
  return {
    success: false,
    code: 'E_PATH_NOT_FOUND',
    message: 'Data Root path is required'
  }
}

async function runScanAccounts({
  api,
  documentObject,
  dataRootInput,
  dbpathStatus,
  accountList,
  selectedAccount,
  nextBtn
}) {
  const rootPath = String(dataRootInput.value || '').trim()
  if (!rootPath) {
    const payload = buildMissingRootPathPayload()
    renderDbPathStatus(dbpathStatus, payload)
    clearAccountList(accountList)
    renderSelectedAccount(selectedAccount, null)
    setNextButtonDisabled(nextBtn, true)
    return payload
  }

  try {
    const result = await api.scanWxids(rootPath)
    renderDbPathStatus(dbpathStatus, result)

    if (!result.success) {
      clearAccountList(accountList)
      renderSelectedAccount(selectedAccount, null)
      setNextButtonDisabled(nextBtn, true)
      return result
    }

    const accounts = result.data && Array.isArray(result.data.accounts)
      ? result.data.accounts
      : []

    renderAccountList({
      documentObject,
      accountListElement: accountList,
      accounts,
      onSelect(account) {
        renderSelectedAccount(selectedAccount, account)
        setNextButtonDisabled(nextBtn, true)
      }
    })

    renderSelectedAccount(selectedAccount, null)
    setNextButtonDisabled(nextBtn, true)
    return result
  } catch (error) {
    const payload = buildDbPathInvokeErrorPayload(error, 'scan account directories')
    renderDbPathStatus(dbpathStatus, payload)
    clearAccountList(accountList)
    renderSelectedAccount(selectedAccount, null)
    setNextButtonDisabled(nextBtn, true)
    return payload
  }
}

function attachDbPathUI({
  api,
  documentObject,
  dataRootInput,
  autoDetectBtn,
  browseRootBtn,
  scanAccountsBtn,
  dbpathStatus,
  accountList,
  selectedAccount,
  nextBtn
}) {
  if (!api || typeof api.autoDetectDataRoot !== 'function' || typeof api.scanWxids !== 'function') {
    throw new Error('dbpath API is required')
  }

  autoDetectBtn.addEventListener('click', () => {
    void runAutoDetectDataRoot({ api, dataRootInput, dbpathStatus })
  })

  if (browseRootBtn && typeof api.selectDataRootDirectory === 'function') {
    browseRootBtn.addEventListener('click', () => {
      void runSelectDataRootDirectory({ api, dataRootInput, dbpathStatus })
    })
  }

  scanAccountsBtn.addEventListener('click', () => {
    void runScanAccounts({
      api,
      documentObject,
      dataRootInput,
      dbpathStatus,
      accountList,
      selectedAccount,
      nextBtn
    })
  })

  renderSelectedAccount(selectedAccount, null)
  setNextButtonDisabled(nextBtn, true)
}

function bootstrapResourceDiagnosticsUi(windowObject, documentObject) {
  if (!windowObject || !documentObject) return

  const api = windowObject.coreExtractionAPI
  const outputElement = documentObject.getElementById('output')
  const checkButton = documentObject.getElementById('checkBtn')

  if (!api || !outputElement || !checkButton) return

  attachResourceDiagnosticsUI({
    api,
    checkButton,
    outputElement,
    autoRun: true
  })
}

function bootstrapDbPathUi(windowObject, documentObject) {
  if (!windowObject || !documentObject) return

  const api = windowObject.coreExtractionAPI
  const dataRootInput = documentObject.getElementById('dataRootInput')
  const autoDetectBtn = documentObject.getElementById('autoDetectBtn')
  const browseRootBtn = documentObject.getElementById('browseRootBtn')
  const scanAccountsBtn = documentObject.getElementById('scanAccountsBtn')
  const dbpathStatus = documentObject.getElementById('dbpathStatus')
  const accountList = documentObject.getElementById('accountList')
  const selectedAccount = documentObject.getElementById('selectedAccount')
  const nextBtn = documentObject.getElementById('nextBtn')

  if (!api || !dataRootInput || !autoDetectBtn || !scanAccountsBtn || !dbpathStatus || !accountList || !selectedAccount || !nextBtn) {
    return
  }

  attachDbPathUI({
    api,
    documentObject,
    dataRootInput,
    autoDetectBtn,
    browseRootBtn,
    scanAccountsBtn,
    dbpathStatus,
    accountList,
    selectedAccount,
    nextBtn
  })
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  bootstrapResourceDiagnosticsUi(window, document)
  bootstrapDbPathUi(window, document)
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    buildInvokeErrorPayload,
    runResourceCheck,
    attachResourceDiagnosticsUI,
    bootstrapResourceDiagnosticsUi,
    buildDbPathInvokeErrorPayload,
    runAutoDetectDataRoot,
    runSelectDataRootDirectory,
    runScanAccounts,
    attachDbPathUI,
    bootstrapDbPathUi
  }
}
