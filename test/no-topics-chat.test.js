import './setup-home.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { start, wait } from './fakes.js'

// A plain group has no topics: one session binds to the chat itself.

const GROUP = { id: -100200, type: 'group', title: 'Team' }
const FORUM = { id: -100300, type: 'supergroup', title: 'Forum', is_forum: true }

/** How many times the bot tried to create a topic. */
function topicCreations(telegram) {
  return telegram.calls.filter((call) => call.method === 'createForumTopic').length
}

/** Every text the bot sent or edited into a menu, oldest first. */
function sentTexts(telegram) {
  return telegram.calls
    .filter((call) => call.method === 'sendMessage' || call.method === 'editMessageText')
    .map((call) => String(call.body.text ?? ''))
}

/** The inline keyboard of the last message that carried one. */
function lastKeyboard(telegram) {
  const call = telegram.calls
    .filter((entry) => entry.method === 'sendMessage' && entry.body.reply_markup !== undefined)
    .at(-1)
  return (call?.body.reply_markup?.inline_keyboard ?? []).flat()
}

/** The inline keyboard of the last send or edit that carried one. */
function lastAnyKeyboard(telegram) {
  const call = telegram.calls
    .filter((entry) => (entry.method === 'sendMessage' || entry.method === 'editMessageText') && entry.body.reply_markup !== undefined)
    .at(-1)
  return (call?.body.reply_markup?.inline_keyboard ?? []).flat()
}

/** Whether an agent received a prompt containing this text. */
function received(agent, text) {
  return (agent?.received ?? []).some((message) => (message.content ?? [])
    .some((block) => typeof block.text === 'string' && block.text.includes(text)))
}

test('a plain group asks for a workspace and binds the chat, not a topic', async () => {
  const run = await start({ language: 'zh', allowedChats: [String(GROUP.id)] })
  try {
    run.telegram.push({ chat: GROUP, text: '看下这个 bug' })
    await wait(300)
    assert.equal(topicCreations(run.telegram), 0, 'no topic is created in a chat without topics')
    assert.ok(sentTexts(run.telegram).some((text) => text.includes('这个群使用哪个工作区')), 'the workspace question is chat-specific')
    assert.deepEqual(lastKeyboard(run.telegram).map((button) => button.callback_data), ['tw:workspace-default', 'tw:workspace-notes'])

    run.telegram.pushCallback(undefined, 'tw:workspace-default', 1, { id: 42 }, GROUP)
    await wait(250)
    assert.ok(sentTexts(run.telegram).some((text) => text.includes('在此群开始新会话')), 'the session picker speaks about the chat')

    run.telegram.pushCallback(undefined, 'tn:workspace-default', 1, { id: 42 }, GROUP)
    await wait(400)
    const state = await run.readState()
    const sessionId = state.threads[`${GROUP.id}:0`]
    assert.equal(typeof sessionId, 'string', 'the chat itself is the binding slot')
    assert.equal(state.sessions[sessionId].chatId, GROUP.id)
    assert.equal(state.sessions[sessionId].threadId, undefined, 'no topic thread is recorded')
    assert.equal(topicCreations(run.telegram), 0)
    assert.ok(received(run.host.live.get(sessionId), '看下这个 bug'), 'the message that opened the group ran once the session was bound')
  } finally {
    run.stop()
  }
})


test('an unauthorized group member can read their id with /id', async () => {
  const run = await start({ language: 'en', allowedChats: [String(GROUP.id)] })
  try {
    run.telegram.push({ chat: GROUP, from: { id: 99, first_name: 'Bo' }, text: '/id' })
    await wait(300)
    const reply = sentTexts(run.telegram).find((text) => text.includes('User:'))
    assert.ok(reply !== undefined, 'the bot answers /id before the user is allowed')
    assert.match(reply, /<code>99<\/code>/)
    assert.match(reply, new RegExp(`<code>${GROUP.id}</code>`))
    assert.equal(run.host.created.length, 0, 'no session is created for the stranger')
  } finally {
    run.stop()
  }
})

test('a bound plain group takes further messages without creating topics', async () => {
  const initialState = {
    sessions: { 'session-chat': { sessionId: 'session-chat', chatId: GROUP.id, title: 'Team chat', cwd: '/tmp/notes', updatedAt: 1 } },
    threads: { [`${GROUP.id}:0`]: 'session-chat' },
  }
  const run = await start({ language: 'zh', allowedChats: [String(GROUP.id)] }, initialState)
  try {
    const agent = run.host.makeAgent('session-chat', '/tmp/notes')
    run.telegram.push({ chat: GROUP, text: '继续' })
    await wait(300)
    assert.equal(topicCreations(run.telegram), 0)
    assert.ok(received(agent, '继续'), 'the prompt reached the bound session')
  } finally {
    run.stop()
  }
})

test('Continue in Telegram binds an existing session to the plain group', async () => {
  const run = await start({ language: 'zh', allowedChats: [String(GROUP.id)] })
  try {
    run.host.sessionRecords.push({ header: { id: 'session-existing', cwd: '/tmp/notes', createdAt: 1 }, live: false })
    run.telegram.pushCallback(undefined, 'c:session-existing', 5, { id: 42 }, GROUP)
    await wait(400)
    const state = await run.readState()
    assert.equal(state.threads[`${GROUP.id}:0`], 'session-existing', 'the picked session owns the chat')
    assert.equal(topicCreations(run.telegram), 0)
  } finally {
    run.stop()
  }
})

test('a forum supergroup still opens sessions in topics', async () => {
  const run = await start({ language: 'zh', allowedChats: [String(FORUM.id)] })
  try {
    run.telegram.push({ chat: FORUM, text: '看下这个 bug' })
    await wait(300)
    assert.equal(topicCreations(run.telegram), 1, 'a forum chat keeps the topic-per-session flow')
  } finally {
    run.stop()
  }
})


test('a quiet group does not acknowledge a steered message', async () => {
  const initialState = {
    sessions: { 'session-chat': { sessionId: 'session-chat', chatId: GROUP.id, title: 'Team chat', cwd: '/tmp/notes', updatedAt: 1 } },
    threads: { [`${GROUP.id}:0`]: 'session-chat' },
  }
  const run = await start({ language: 'en', allowedChats: [String(GROUP.id)], groupQuiet: true }, initialState)
  try {
    const agent = run.host.makeAgent('session-chat', '/tmp/notes')
    agent.whenIdle = () => new Promise(() => {})
    run.telegram.push({ chat: GROUP, text: 'long task' })
    await wait(250)
    agent.status = 'running'
    agent.emit('session/event', { id: 'session-chat' }, { type: 'turn/start', data: { turn: 2 } })
    run.telegram.push({ chat: GROUP, text: 'steer from phone' })
    await wait(300)
    assert.equal(agent.steered.length, 1, 'the message reached the running turn')
    assert.equal(run.telegram.calls.filter((call) => call.method === 'setMessageReaction').length, 0, 'no reaction in a quiet group')
    assert.ok(!sentTexts(run.telegram).some((text) => text.includes('Sent to the running turn')), 'no steer note in a quiet group')
  } finally {
    run.stop()
  }
})

test('a plain group starts its session with groupPreset', async () => {
  const run = await start({
    language: 'zh',
    allowedChats: [String(GROUP.id)],
    agentPreset: 'standard',
    groupPreset: 'group-chat',
  })
  try {
    run.telegram.push({ chat: GROUP, text: '兄弟们好' })
    await wait(300)
    run.telegram.pushCallback(undefined, 'tw:workspace-default', 1, { id: 42 }, GROUP)
    await wait(250)
    run.telegram.pushCallback(undefined, 'tn:workspace-default', 1, { id: 42 }, GROUP)
    await wait(400)
    assert.equal(run.host.created.at(-1)?.agentPreset, 'group-chat', 'the group session mounts groupPreset')
  } finally {
    run.stop()
  }
})

test('groupQuiet keeps reasoning and tool calls out of a group', async () => {
  const initialState = {
    sessions: { 'session-chat': { sessionId: 'session-chat', chatId: GROUP.id, title: 'Team chat', cwd: '/tmp/notes', updatedAt: 1 } },
    threads: { [`${GROUP.id}:0`]: 'session-chat' },
  }
  const run = await start({
    language: 'en',
    allowedChats: [String(GROUP.id)],
    showThinking: true,
    showToolCalls: true,
    groupQuiet: true,
  }, initialState)
  try {
    const agent = run.host.makeAgent('session-chat', '/tmp/notes')
    run.telegram.push({ chat: GROUP, text: 'hello' })
    await wait(300)
    agent.emit('session/event', { id: 'session-chat' }, { type: 'turn/start', data: { turn: 't1' } })
    agent.emit('agent/assistant-stream', { frame: { type: 'chunk', chunk: { type: 'reasoning-delta', text: 'hidden thought' } } })
    agent.emit('agent/assistant-stream', { frame: { type: 'chunk', chunk: { type: 'block-end', block: { type: 'tool-call', id: 'tool-1', name: 'web_search', arguments: '{}' } } } })
    await wait(500)
    const texts = sentTexts(run.telegram)
    assert.ok(!texts.some((text) => text.includes('hidden thought')), 'a quiet group shows no reasoning')
    assert.ok(!texts.some((text) => text.includes('💭')), 'a quiet group shows no thinking placeholder')
    assert.ok(!texts.some((text) => text.includes('web_search')), 'a quiet group shows no tool call')
    assert.ok(!texts.some((text) => text.includes('Generating')), 'a quiet group shows no generating placeholder')
  } finally {
    run.stop()
  }
})

test('without groupQuiet a group still shows reasoning', async () => {
  const initialState = {
    sessions: { 'session-chat': { sessionId: 'session-chat', chatId: GROUP.id, title: 'Team chat', cwd: '/tmp/notes', updatedAt: 1 } },
    threads: { [`${GROUP.id}:0`]: 'session-chat' },
  }
  const run = await start({
    language: 'en',
    allowedChats: [String(GROUP.id)],
    showThinking: true,
    showToolCalls: true,
    groupQuiet: false,
  }, initialState)
  try {
    run.host.makeAgent('session-chat', '/tmp/notes')
    run.telegram.push({ chat: GROUP, text: 'hello' })
    await wait(300)
    assert.ok(sentTexts(run.telegram).some((text) => text.includes('💭')), 'the switch turns the group preview back on')
    assert.ok(sentTexts(run.telegram).some((text) => text.includes('Generating')), 'and the generating placeholder')
  } finally {
    run.stop()
  }
})

test('the session picker offers a mode after the workspace choice', async () => {
  const presets = [
    { id: 'standard', name: 'Standard', order: 1 },
    { id: 'group-chat', name: '嗨哥们', order: 20 },
  ]
  const run = await start(
    { language: 'en', allowedChats: [String(GROUP.id)], groupPreset: 'group-chat', agentPreset: 'standard' },
    {},
    ({ host }) => {
      host.ctx.provide('agentPresets', {
        list: async () => presets,
        mount: async () => ({}),
      })
    },
  )
  try {
    run.telegram.push({ chat: GROUP, text: 'hello' })
    await wait(300)
    run.telegram.pushCallback(undefined, 'tw:workspace-default', 1, { id: 42 }, GROUP)
    await wait(250)
    const modeButton = lastAnyKeyboard(run.telegram).find((button) => button.callback_data.startsWith('tm:'))
    assert.ok(modeButton !== undefined, 'the session picker has a mode row')
    assert.match(modeButton.text, /Session mode/)

    run.telegram.pushCallback(undefined, modeButton.callback_data, 1, { id: 42 }, GROUP)
    await wait(250)
    const choice = lastAnyKeyboard(run.telegram).find((button) => button.callback_data.endsWith(':standard'))
    assert.ok(choice !== undefined, 'the mode picker lists Standard')

    run.telegram.pushCallback(undefined, choice.callback_data, 1, { id: 42 }, GROUP)
    await wait(250)
    const chosenRow = lastAnyKeyboard(run.telegram).find((button) => button.callback_data.startsWith('tm:'))
    assert.match(chosenRow.text, /Standard/, 'the picker shows the chosen mode')

    run.telegram.pushCallback(undefined, 'tn:workspace-default', 1, { id: 42 }, GROUP)
    await wait(400)
    assert.equal(run.host.created.at(-1)?.agentPreset, 'standard', 'the new session uses the chosen mode')
  } finally {
    run.stop()
  }
})

test('the session menu sets the mode used by the next /new', async () => {
  const presets = [
    { id: 'standard', name: 'Standard', order: 1 },
    { id: 'group-chat', name: '嗨哥们', order: 20 },
  ]
  const initialState = {
    sessions: { 'session-chat': { sessionId: 'session-chat', chatId: GROUP.id, title: 'Team chat', cwd: '/tmp/notes', updatedAt: 1 } },
    threads: { [`${GROUP.id}:0`]: 'session-chat' },
  }
  const run = await start(
    { language: 'en', allowedChats: [String(GROUP.id)], groupPreset: 'group-chat', agentPreset: 'standard' },
    initialState,
    ({ host }) => {
      host.ctx.provide('agentPresets', {
        list: async () => presets,
        mount: async () => ({}),
      })
    },
  )
  try {
    run.host.makeAgent('session-chat', '/tmp/notes')
    run.telegram.push({ chat: GROUP, text: '/menu' })
    await wait(300)
    const menuButton = lastAnyKeyboard(run.telegram).find((button) => button.callback_data === 'tpm:')
    assert.ok(menuButton !== undefined, 'the session menu offers the new-session mode')
    assert.match(menuButton.text, /嗨哥们/, 'the menu shows the current default')

    run.telegram.pushCallback(undefined, 'tpm:', 1, { id: 42 }, GROUP)
    await wait(250)
    const choice = lastAnyKeyboard(run.telegram).find((button) => button.callback_data === 'tpp:standard')
    assert.ok(choice !== undefined, 'the mode picker lists Standard')

    run.telegram.pushCallback(undefined, 'tpp:standard', 1, { id: 42 }, GROUP)
    await wait(250)
    const updated = lastAnyKeyboard(run.telegram).find((button) => button.callback_data === 'tpm:')
    assert.match(updated.text, /Standard/, 'the menu shows the chosen mode')

    run.telegram.push({ chat: GROUP, text: '/new' })
    await wait(400)
    assert.equal(run.host.created.at(-1)?.agentPreset, 'standard', '/new uses the chosen mode')
  } finally {
    run.stop()
  }
})

test('topic-only commands explain the chat has no topics', async () => {
  const initialState = {
    sessions: { 'session-chat': { sessionId: 'session-chat', chatId: GROUP.id, title: 'Team chat', cwd: '/tmp/notes', updatedAt: 1 } },
    threads: { [`${GROUP.id}:0`]: 'session-chat' },
  }
  const run = await start({ language: 'zh', allowedChats: [String(GROUP.id)] }, initialState)
  try {
    run.host.makeAgent('session-chat', '/tmp/notes')
    for (const [command, expected] of [
      ['/rename 新名字', '这个群没有主题可改名'],
      ['/fork', '分叉需要一个新主题来安放'],
      ['/topic wipe', '这个群没有主题，/topic 只对开启了 Topics 的群有效'],
    ]) {
      run.telegram.push({ chat: GROUP, text: command })
      await wait(250)
      assert.ok(sentTexts(run.telegram).some((text) => text.includes(expected)), `${command} explains itself`)
    }
    assert.equal(topicCreations(run.telegram), 0)
  } finally {
    run.stop()
  }
})
