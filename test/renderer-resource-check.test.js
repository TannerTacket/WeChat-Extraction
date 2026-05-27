const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')

const APP_JS_PATH = path.resolve(__dirname, '../renderer/app.js')

function flushMicrotasks() {
  return new Promise((resolve) => setImmediate(resolve))
}

function createFakeDom(diagnoseSequence) {
  const output = { textContent: '' }
  const listeners = new Map()
  let callIndex = 0

  const checkBtn = {
    addEventListener(eventName, handler) {
      listeners.set(eventName, handler)
    },
    click() {
      const handler = listeners.get('click')
      if (handler) handler()
    }
  }

  const api = {
    calls: 0,
    async diagnoseResources() {
      this.calls += 1
      const item = diagnoseSequence[Math.min(callIndex, diagnoseSequence.length - 1)]
      callIndex += 1
      return item
    }
  }

  const document = {
    getElementById(id) {
      if (id === 'output') return output
      if (id === 'checkBtn') return checkBtn
      return null
    }
  }

  return { output, checkBtn, api, document }
}

function loadRendererScriptWithDom(dom) {
  delete require.cache[APP_JS_PATH]
  global.document = dom.document
  global.window = { coreExtractionAPI: dom.api }
  require(APP_JS_PATH)
}

function cleanupRendererGlobals() {
  delete global.document
  delete global.window
  delete require.cache[APP_JS_PATH]
}

test('runs diagnostics on startup and renders structured result in UI', async () => {
  const initialPayload = {
    success: false,
    code: 'E_RUNTIME_DLL_MISSING',
    message: 'Missing required resource: runtime/win32/vcruntime140.dll',
    detail: 'E:/fake/resources/runtime/win32/vcruntime140.dll'
  }

  const dom = createFakeDom([initialPayload])
  loadRendererScriptWithDom(dom)
  await flushMicrotasks()

  assert.equal(dom.api.calls, 1)
  assert.deepEqual(JSON.parse(dom.output.textContent), initialPayload)

  cleanupRendererGlobals()
})

test('keeps manual check button behavior after startup auto-check', async () => {
  const firstPayload = {
    success: false,
    code: 'E_KEY_DLL_MISSING',
    message: 'Missing required resource: key/win32/x64/wx_key.dll',
    detail: 'E:/fake/resources/key/win32/x64/wx_key.dll'
  }
  const secondPayload = {
    success: true,
    resourcesRoot: 'E:/fake/resources',
    checked: []
  }

  const dom = createFakeDom([firstPayload, secondPayload])
  loadRendererScriptWithDom(dom)
  await flushMicrotasks()

  assert.equal(dom.api.calls, 1)
  assert.deepEqual(JSON.parse(dom.output.textContent), firstPayload)

  dom.checkBtn.click()
  await flushMicrotasks()

  assert.equal(dom.api.calls, 2)
  assert.deepEqual(JSON.parse(dom.output.textContent), secondPayload)

  cleanupRendererGlobals()
})
