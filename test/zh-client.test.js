import './setup-home.js'
// The Web settings page's Chinese dictionary, run without a browser: client.js
// registers its factory with window.__ModuleLoader__, so the test supplies that
// loader, a tiny React stand-in and a recording plugin context.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))

let registration
globalThis.window = { __ModuleLoader__: { load: (entry) => { registration = entry } } }
await import('../client.js')

const react = {
  createElement: (type, props, ...children) => ({ type, props: props ?? {}, children: children.flat() }),
  useMemo: (make) => make(),
  useState: (value) => [value, () => {}],
  useEffect: () => {},
  useCallback: (fn) => fn,
  useRef: (value) => ({ current: value }),
}
const primitives = { Button: 'Button', SettingsSecretField: 'SettingsSecretField', Switch: 'Switch' }
const client = registration.factory((name) => {
  if (name === 'react') return react
  if (name === '@deepseek-ai/dsh-client-ui-primitives') return primitives
  throw new Error(`unexpected module ${name}`)
})

test('the bundle registers under the package name the manifest serves', () => {
  assert.equal(registration.id, pkg.name, 'the bundle id is the package name the loader looks up')
  assert.equal(client.NS, 'telegram-bot', 'the settings namespace stays telegram-bot so profiles keep their config')
})

test('the settings page registers a zh dictionary next to en and ru', () => {
  const locales = []
  const languages = []
  const ctx = {
    locale: {
      bind: () => (key) => key,
      register: (ns, locale, dict) => { locales.push({ ns, locale, dict }); return () => {} },
      addLanguage: (language) => { languages.push(language); return () => {} },
    },
    effect: (fn) => fn(),
    configForms: {
      get: () => ({ subscribe: () => () => {}, getSnapshot: () => ({ status: 'ready', value: {} }) }),
      whileServed: (_namespaces, fn) => fn(),
    },
    slots: {
      inject: (_name, fn) => fn(),
      register: () => () => {},
    },
    inject: (_names, fn) => fn({ uiConversation: { events: { register: () => () => {} } } }),
  }
  client.apply(ctx)

  const dictionaries = new Map(locales.map((entry) => [entry.locale, entry]))
  assert.ok(dictionaries.has('en'))
  assert.ok(dictionaries.has('ru'))
  assert.ok(dictionaries.has('zh'), 'the settings page has a Chinese dictionary')
  assert.ok(locales.every((entry) => entry.ns === 'telegram-bot'))

  const en = dictionaries.get('en').dict
  const zh = dictionaries.get('zh').dict
  assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort(), 'zh carries exactly the en keys')
  assert.equal(zh.title, 'Telegram 机器人')
  assert.equal(zh.allowedUsers, '允许的用户')
  assert.equal(zh.save, '保存')
  assert.notEqual(zh.title, en.title)

  assert.deepEqual(languages.map((language) => language.id), ['ru'], 'zh is built in: only ru is added as a language pack')
})
