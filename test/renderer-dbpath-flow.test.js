const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')

const APP_JS_PATH = path.resolve(__dirname, '../renderer/app.js')

function flushMicrotasks() {
  return new Promise((resolve) => setImmediate(resolve))
}

function createFakeElement(initial = {}) {
  const listeners = new Map()
  return {
    textContent: initial.textContent || '',
    value: initial.value || '',
    disabled: Boolean(initial.disabled),
    checked: Boolean(initial.checked),
    innerHTML: initial.innerHTML || '',
    dataset: {},
    children: [],
    addEventListener(eventName, handler) {
      listeners.set(eventName, handler)
    },
    click() {
      const handler = listeners.get('click')
      if (handler) handler({ target: this })
    },
    triggerChange() {
      const handler = listeners.get('change')
      if (handler) handler({ target: this })
    },
    appendChild(child) {
      this.children.push(child)
      return child
    }
  }
}

function createFakeDom(apiOverrides = {}) {
  const output = createFakeElement({ textContent: '' })
  const checkBtn = createFakeElement()

  const dataRootInput = createFakeElement({ value: '' })
  const autoDetectBtn = createFakeElement()
  const browseRootBtn = createFakeElement()
  const scanAccountsBtn = createFakeElement()
  const dbpathStatus = createFakeElement({ textContent: '' })
  const accountList = createFakeElement()
  const selectedAccount = createFakeElement({ textContent: '' })
  const nextBtn = createFakeElement({ disabled: true })

  const elements = {
    output,
    checkBtn,
    dataRootInput,
    autoDetectBtn,
    browseRootBtn,
    scanAccountsBtn,
    dbpathStatus,
    accountList,
    selectedAccount,
    nextBtn
  }

  const document = {
    getElementById(id) {
      return elements[id] || null
    },
    createElement(tag) {
      const el = createFakeElement()
      el.tagName = tag
      return el
    }
  }

  const baseApi = {
    async diagnoseResources() {
      return { success: true, resourcesRoot: 'E:/fake/resources', checked: [] }
    },
    async autoDetectDataRoot() {
      return { success: true, data: { rootPath: 'E:/auto/xwechat_files' } }
    },
    async scanWxids(rootPath) {
      return {
        success: true,
        data: {
          rootPath,
          accounts: [{ accountId: 'wxid_a', accountPath: `${rootPath}/wxid_a` }]
        }
      }
    },
    async selectDataRootDirectory() {
      return { success: true, data: { rootPath: 'E:/manual/xwechat_files' } }
    }
  }

  const api = { ...baseApi, ...apiOverrides }

  return { document, elements, api }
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

test('dbpath UI supports auto-detect and account scan/selection flow', async () => {
  const dom = createFakeDom({
    async scanWxids(rootPath) {
      return {
        success: true,
        data: {
          rootPath,
          accounts: [
            { accountId: 'wxid_a', accountPath: `${rootPath}/wxid_a` },
            { accountId: 'wxid_b', accountPath: `${rootPath}/wxid_b` }
          ]
        }
      }
    }
  })
  loadRendererScriptWithDom(dom)
  await flushMicrotasks()

  dom.elements.autoDetectBtn.click()
  await flushMicrotasks()
  assert.equal(dom.elements.dataRootInput.value, 'E:/auto/xwechat_files')

  dom.elements.scanAccountsBtn.click()
  await flushMicrotasks()

  assert.equal(dom.elements.accountList.children.length, 2)

  const firstItem = dom.elements.accountList.children[0]
  firstItem.triggerChange()
  assert.match(dom.elements.selectedAccount.textContent, /wxid_a/)
  assert.equal(dom.elements.nextBtn.disabled, true)

  cleanupRendererGlobals()
})

test('dbpath UI shows structured error when scan path is missing', async () => {
  const dom = createFakeDom({
    async autoDetectDataRoot() {
      return { success: true, data: { rootPath: 'E:/missing/xwechat_files' } }
    },
    async scanWxids() {
      return {
        success: false,
        code: 'E_PATH_NOT_FOUND',
        message: 'Data Root path does not exist'
      }
    }
  })
  loadRendererScriptWithDom(dom)
  await flushMicrotasks()

  dom.elements.autoDetectBtn.click()
  await flushMicrotasks()

  dom.elements.scanAccountsBtn.click()
  await flushMicrotasks()

  assert.match(dom.elements.dbpathStatus.textContent, /E_PATH_NOT_FOUND/)

  cleanupRendererGlobals()
})
