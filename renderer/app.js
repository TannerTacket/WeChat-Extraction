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

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  bootstrapResourceDiagnosticsUi(window, document)
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    buildInvokeErrorPayload,
    runResourceCheck,
    attachResourceDiagnosticsUI,
    bootstrapResourceDiagnosticsUi
  }
}
