import './setup-home.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { start, wait } from './fakes.js'

/** The last Bot API call of one method. */
function lastCall(telegram, method) {
  return telegram.calls.filter((call) => call.method === method).at(-1)
}

test('Chinese (zh): /start and the command menu', async () => {
  const run = await start({ language: 'zh' })
  try {
    run.telegram.push({ text: '/start' })
    await wait(300)
    const reply = lastCall(run.telegram, 'sendMessage').body.text
    assert.match(reply, /Telegram 机器人已启用/u)
    assert.match(reply, /已连接为/u)
    assert.match(reply, /首次使用/u)
    assert.match(reply, /命令/u)
    assert.doesNotMatch(reply, /Telegram bot enabled|Connected as|First run/u)

    const menu = lastCall(run.telegram, 'setMyCommands')
    assert.equal(menu.body.language_code, 'zh', 'the Chinese menu is published for zh clients')
    assert.deepEqual(menu.body.commands[0], { command: 'start', description: '启动机器人并显示帮助' })
    assert.equal(menu.body.commands.length, 19, 'every command keeps its name and gets a Chinese description')
  } finally {
    run.stop()
  }
})

test('Chinese (zh): unknown command and empty topic hints', async () => {
  const run = await start({ language: 'zh' })
  try {
    run.telegram.push({ text: '/nosuchcommand' })
    await wait(250)
    assert.equal(lastCall(run.telegram, 'sendMessage').body.text, '未知命令。/help 可以查看命令列表。')

    run.telegram.push({ message_thread_id: 8001, text: '/last' })
    await wait(250)
    assert.equal(lastCall(run.telegram, 'sendMessage').body.text, '这个主题还没有绑定会话。/sessions。')
  } finally {
    run.stop()
  }
})

test('Chinese (zh): setup mode hint keeps its ids inside <code>', async () => {
  // Nobody allowed yet: a private caller gets the first-run hint instead of a session.
  const run = await start({ language: 'zh', allowedUsers: [], allowedChats: [] })
  try {
    run.telegram.push({ text: 'hello' })
    await wait(400)
    const text = run.telegram.calls
      .filter((call) => call.method === 'sendMessage')
      .map((call) => call.body.text)
      .find((value) => value.startsWith('设置模式。'))
    assert.match(text, /^设置模式。/u)
    assert.match(text, /你的 user id：<code>42<\/code>/u)
    assert.match(text, /你的 chat id：<code>100<\/code>/u)
    assert.match(text, /<b>设置 → Telegram → 允许的用户<\/b>/u)
    assert.match(text, /按“重启机器人”/u)
  } finally {
    run.stop()
  }
})

test('Chinese (zh): approval prompt buttons', async () => {
  const existing = {
    'session-old': { sessionId: 'session-old', chatId: 100, threadId: 5000, title: 'Old topic', cwd: '/tmp/notes', updatedAt: 1 },
  }
  const run = await start({ language: 'zh' }, { sessions: existing, threads: { '100:5000': 'session-old' } })
  try {
    const agent = run.host.makeAgent('session-old', '/tmp/notes')
    // Keep the turn open: an approval only goes to Telegram while its own turn runs.
    agent.whenIdle = () => new Promise(() => {})
    run.telegram.push({ message_thread_id: 5000, text: 'run it' })
    await wait(250)
    assert.ok(agent.received.length > 0, 'the prompt reached the bound agent')

    void agent.emit('approval/request', { toolName: 'bash', reason: 'needs the network' }, () => 'rejected')
    await wait(250)
    const prompt = lastCall(run.telegram, 'sendMessage')
    assert.match(prompt.body.text, /需要审批/u)
    assert.match(prompt.body.text, /<b>工具:<\/b> <code>bash<\/code>/u)
    assert.match(prompt.body.text, /<b>会话:<\/b> <code>session-old<\/code>/u)
    const buttons = prompt.body.reply_markup.inline_keyboard.flat()
    assert.deepEqual(buttons.map((button) => button.text), ['❌ 拒绝', '✅ 允许'])
  } finally {
    run.stop()
  }
})

test('English is untouched when language is en', async () => {
  const run = await start({ language: 'en' })
  try {
    run.telegram.push({ text: '/start' })
    await wait(300)
    assert.match(lastCall(run.telegram, 'sendMessage').body.text, /Telegram bot enabled/u)
    const menu = lastCall(run.telegram, 'setMyCommands')
    assert.deepEqual(menu.body.commands[0], { command: 'start', description: 'Start the bot and show help' })
  } finally {
    run.stop()
  }
})
