import './setup-home.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { maskSecrets } from '../src/masking.js'
import { start, wait } from './fakes.js'

// Approvals and structured questions reach the Web UI and the topic at once,
// and the first answer wins. Masking keeps credentials out of Telegram text.

// Built at runtime: a credential-shaped string literal is rewritten before the
// test runs, which would make these assertions compare against a placeholder.
const KEY = 'sk-' + 'ybdnzqhowt6035612235'

const BOUND = {
  sessions: { 'session-chat': { sessionId: 'session-chat', chatId: 100, threadId: 5000, title: 'Chat', cwd: '/tmp/notes', updatedAt: 1 } },
  threads: { '100:5000': 'session-chat' },
}

/** The last Bot API call of one method. */
function lastCall(telegram, method) {
  return telegram.calls.filter((call) => call.method === method).at(-1)
}

/** Every text the bot sent or edited, oldest first. */
function sentTexts(telegram) {
  return telegram.calls
    .filter((call) => call.method === 'sendMessage' || call.method === 'editMessageText')
    .map((call) => String(call.body.text ?? ''))
}

/** A bound session whose turn stays open, as a Telegram-started turn does. */
async function boundRun(config = {}) {
  const run = await start({ language: 'zh', ...config }, BOUND)
  const agent = run.host.makeAgent('session-chat', '/tmp/notes')
  agent.whenIdle = () => new Promise(() => {})
  run.telegram.push({ message_thread_id: 5000, text: '开始' })
  await wait(250)
  return { run, agent }
}

test('an approval answered in the Web UI closes the Telegram prompt', async () => {
  const { run, agent } = await boundRun()
  try {
    const [outcome] = await Promise.all(agent.emit(
      'approval/request',
      { toolName: 'bash', reason: '需要网络', signal: new AbortController().signal },
      () => Promise.resolve('rejected'),
    ))
    assert.equal(outcome, 'rejected', 'the Web answer is the approval outcome')
    await wait(200)
    assert.ok(sentTexts(run.telegram).some((text) => text.includes('已在 Web 端拒绝')), 'the topic shows where it was decided')
  } finally {
    run.stop()
  }
})

test('without a Web client the Telegram buttons still decide', async () => {
  const { run, agent } = await boundRun()
  try {
    const pending = agent.emit(
      'approval/request',
      { toolName: 'bash', reason: '需要网络', signal: new AbortController().signal },
      () => Promise.resolve('unavailable'),
    )
    await wait(200)
    const prompt = lastCall(run.telegram, 'sendMessage')
    const buttons = prompt.body.reply_markup.inline_keyboard.flat()
    const allow = buttons.find((button) => button.text.includes('允许'))
    assert.ok(allow !== undefined, 'the topic still offers the choice')
    run.telegram.pushCallback(5000, allow.callback_data, prompt.result.message_id)
    const [outcome] = await Promise.all(pending)
    assert.equal(outcome, 'allowed-once')
  } finally {
    run.stop()
  }
})

test('a question answered in the Web UI closes the Telegram prompt', async () => {
  const { run, agent } = await boundRun()
  try {
    const answer = { answers: [{ id: 'q1', selected: ['A'] }] }
    const [outcome] = await Promise.all(agent.emit(
      'user-questions/request',
      { questions: [{ id: 'q1', question: '选哪个', options: [{ label: 'A' }, { label: 'B' }] }], signal: new AbortController().signal },
      () => Promise.resolve(answer),
    ))
    assert.deepEqual(outcome, answer)
    await wait(200)
    assert.ok(sentTexts(run.telegram).some((text) => text.includes('已在 Web 端作答')))
  } finally {
    run.stop()
  }
})

test('a typed answer is hidden in the summary and still reaches the session', async () => {
  const { run, agent } = await boundRun()
  try {
    const pending = agent.emit(
      'user-questions/request',
      { questions: [{ id: 'q1', question: '你的密钥？' }], signal: new AbortController().signal },
      () => Promise.reject(new Error('no user-questions answerer accepted the request')),
    )
    await wait(200)
    run.telegram.push({ message_thread_id: 5000, text: KEY })
    await wait(300)
    const texts = sentTexts(run.telegram)
    assert.ok(texts.some((text) => text.includes('已记录回答')), 'the answer is confirmed')
    assert.ok(texts.every((text) => !text.includes(KEY.slice(8))), 'the answer text is never repeated in the chat')
    const [answer] = await Promise.all(pending)
    assert.equal(answer.answers[0].custom, KEY, 'the session still gets the real answer')
  } finally {
    run.stop()
  }
})

test('mirrored Web prompts mask recognized credentials', async () => {
  const { run, agent } = await boundRun()
  try {
    agent.emit('session/event', agent.session, {
      type: 'user/message',
      data: {
        id: 'web-1',
        role: 'user',
        content: [{ type: 'text', text: `key ${KEY} done` }],
        source: { kind: 'user' },
      },
    })
    await wait(200)
    const mirrored = sentTexts(run.telegram).find((text) => text.includes('来自 Web'))
    assert.ok(mirrored !== undefined, 'the Web prompt is mirrored')
    assert.ok(mirrored.includes(KEY.slice(0, 8)), 'the first eight characters stay readable')
    assert.ok(mirrored.includes('*'), 'the rest is starred')
    assert.ok(!mirrored.includes(KEY.slice(8)), 'the secret tail never reaches Telegram')
  } finally {
    run.stop()
  }
})

test('interactive: telegram keeps the Web UI out of approvals', async () => {
  const { run, agent } = await boundRun({ interactive: 'telegram' })
  try {
    let asked = false
    agent.emit(
      'approval/request',
      { toolName: 'bash', reason: '需要网络', signal: new AbortController().signal },
      () => { asked = true; return Promise.resolve('rejected') },
    )
    await wait(200)
    assert.equal(asked, false, 'the downstream answerer is not consulted')
    assert.ok(lastCall(run.telegram, 'sendMessage').body.reply_markup !== undefined, 'the topic still shows the buttons')
  } finally {
    run.stop()
  }
})

test('maskSecrets keeps the first eight characters of each credential', () => {
  const masked = maskSecrets(`before ${KEY} after`)
  assert.equal(masked, `before ${KEY.slice(0, 8)}${'*'.repeat(KEY.length - 8)} after`)
  assert.equal(maskSecrets('nothing to hide here'), 'nothing to hide here')
  assert.equal(maskSecrets(''), '')
})
