import './setup-home.js'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'
import { STATUS_DIR } from '../src/constants.js'
import { start } from './fakes.js'

/** @returns the calls of one Bot API method. */
function callsOf(telegram, method) {
  return telegram.calls.filter((call) => call.method === method)
}

test('notify opens the notification topic once and reuses it', async () => {
  const app = await start({ controlChat: '100', notifyTopicName: '通知' })
  try {
    const service = app.host.ctx.get('telegramTopics')
    assert.equal(typeof service?.send, 'function')

    const first = await service.send({ to: 'notify', text: 'feishu is down' })
    assert.equal(first.chatId, 100)
    assert.ok(Number.isSafeInteger(first.threadId) && first.threadId > 0)
    assert.equal(first.topic, '通知')

    const created = callsOf(app.telegram, 'createForumTopic')
    assert.equal(created.length, 1)
    assert.equal(created[0].body.name, '通知')
    const sent = callsOf(app.telegram, 'sendMessage')
    assert.equal(sent.at(-1).body.message_thread_id, first.threadId)

    const second = await service.send({ to: 'notify', text: 'feishu recovered' })
    assert.equal(second.threadId, first.threadId)
    assert.equal(callsOf(app.telegram, 'createForumTopic').length, 1)

    const published = JSON.parse(await readFile(join(STATUS_DIR, 'notify.json'), 'utf8'))
    assert.equal(published.chatId, 100)
    assert.equal(published.threadId, first.threadId)
    assert.equal(published.name, '通知')
    assert.equal((await app.readState()).notifyThread.threadId, first.threadId)
  } finally {
    app.stop()
  }
})

test('notify forgets a deleted topic and opens a new one', async () => {
  const app = await start({ controlChat: '100', notifyTopicName: '通知' })
  try {
    const service = app.host.ctx.get('telegramTopics')
    const first = await service.send({ to: 'notify', text: 'one' })
    app.telegram.goneThreads.set(first.threadId, 'Bad Request: message thread not found')

    const second = await service.send({ to: 'notify', text: 'two' })
    assert.notEqual(second.threadId, first.threadId)
    assert.equal(callsOf(app.telegram, 'createForumTopic').length, 2)
    assert.equal((await app.readState()).notifyThread.threadId, second.threadId)
  } finally {
    app.stop()
  }
})

test('notifyTopic pins an existing thread id', async () => {
  const app = await start({ controlChat: '100', notifyTopic: '500' }, { threads: { '100:500': 'session-pinned' } })
  try {
    const service = app.host.ctx.get('telegramTopics')
    const result = await service.send({ to: 'notify', text: 'pinned' })
    assert.equal(result.threadId, 500)
    assert.equal(result.chatId, 100)
    assert.equal(callsOf(app.telegram, 'createForumTopic').length, 0)
    assert.equal(callsOf(app.telegram, 'sendMessage').at(-1).body.message_thread_id, 500)
  } finally {
    app.stop()
  }
})

test('notify without a control chat says how to get one', async () => {
  const app = await start({ allowedUsers: ['@someone'], controlChat: '' })
  try {
    const service = app.host.ctx.get('telegramTopics')
    await assert.rejects(service.send({ to: 'notify', text: 'x' }), /control chat/i)
  } finally {
    app.stop()
  }
})
