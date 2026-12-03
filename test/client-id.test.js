import './setup-home.js'
// The browser half registers itself under an id that must equal the package
// name, or DSH's module loader never finds it. Its bundle settings slot must
// use the same package name as its key, or the plugin page never shows the
// bundle's own configuration. client.js must also stay the shipped copy of
// src/client.js.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

async function loadEntry() {
  let entry
  globalThis.window = { __ModuleLoader__: { load: (module) => { entry = module } } }
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  try {
    new Function(source)()
  } finally {
    delete globalThis.window
  }
  return { entry, source }
}

function makeClient(entry) {
  const react = {
    createElement: (type, props, ...children) => ({ type, props: props ?? {}, children: children.flat() }),
    useMemo: (make) => make(),
    useState: (value) => [value, () => {}],
    useEffect: () => {},
    useCallback: (fn) => fn,
    useRef: (value) => ({ current: value }),
  }
  const primitives = { Button: 'Button', SettingsSecretField: 'SettingsSecretField', Switch: 'Switch' }
  return entry.factory((name) => {
    if (name === 'react') return react
    if (name === '@deepseek-ai/dsh-client-ui-primitives') return primitives
    throw new Error(`unexpected module ${name}`)
  })
}

test('client.js registers under the package name and matches src/client.js', async () => {
  const { entry, source } = await loadEntry()
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
  assert.equal(entry.id, pkg.name)
  assert.equal(source, await readFile(new URL('../src/client.js', import.meta.url), 'utf8'))
})

test('the bundle settings slot is keyed by the package name', async () => {
  const { entry } = await loadEntry()
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
  const client = makeClient(entry)
  const slots = []
  const ctx = {
    locale: {
      bind: () => (key) => key,
      register: () => () => {},
      addLanguage: () => () => {},
    },
    effect: (fn) => fn(),
    configForms: {
      get: () => ({
        subscribe: () => () => {},
        getSnapshot: () => ({ status: 'ready', value: {} }),
      }),
      whileServed: (_namespaces, fn) => fn(),
    },
    slots: {
      inject: (_name, fn) => fn(),
      register: (options) => { slots.push(options); return () => {} },
    },
    inject: (_names, fn) => fn({ uiConversation: { events: { register: () => () => {} } } }),
  }
  client.apply(ctx)

  const bundle = slots.find((slot) => slot.name === 'plugins.bundle.config')
  assert.ok(bundle, 'the bundle settings slot is registered')
  assert.equal(bundle.key, pkg.name, 'DSH keys the bundle page config by the installed package name')
})
