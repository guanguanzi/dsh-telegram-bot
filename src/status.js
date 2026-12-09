/** Local runtime diagnostics snapshot. */
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { STATUS_DIR } from './constants.js'

/** Where the resolved notification topic is published for out-of-process senders. */
const NOTIFY_PATH = join(STATUS_DIR, 'notify.json')

/** Last published runtime snapshot, mirrored to a local diagnostics file. */
let runtimeStatus = {
  state: 'starting',
  detail: '',
  username: '',
  updatedAt: new Date().toISOString(),
  transport: 'https-ipv4',
  version: '0.3.0',
  agentBridge: 'v1',
  codeRevision: 'interactive-both',
  lastPollAt: 0,
  lastMessageAt: 0,
  lastChatId: null,
  lastFromId: null,
  lastUpdateType: null,
  lastUpdateAt: 0,
  lastOutcome: null,
}

/**
 * Persist a local runtime snapshot for diagnostics. This file is intentionally
 * separate from the user settings: status changes must never rewrite the
 * profile patch or trigger a configuration reload.
 * @param patch - fields to merge into the current snapshot.
 * @returns resolves after the best-effort write.
 */
async function publishStatus(patch) {
  runtimeStatus = { ...runtimeStatus, ...patch, updatedAt: new Date().toISOString() }
  try {
    await mkdir(STATUS_DIR, { recursive: true })
    await writeFile(join(STATUS_DIR, 'status.json'), JSON.stringify(runtimeStatus, null, 2) + '\n', { mode: 0o600 })
  } catch {
    // Diagnostics must never take the runtime down.
  }
}

/**
 * Publish the resolved `notify` target so scripts that cannot read the spool's
 * answer (an alert fired while the bot is down) still know where to send.
 * @param target - `{ chatId, threadId, name, updatedAt }`, or null to forget it.
 * @returns resolves after the best-effort write.
 */
async function publishNotifyTarget(target) {
  try {
    await mkdir(STATUS_DIR, { recursive: true })
    await writeFile(NOTIFY_PATH, JSON.stringify(target, null, 2) + '\n', { mode: 0o600 })
  } catch {
    // Diagnostics must never take the runtime down.
  }
}

export { NOTIFY_PATH, publishNotifyTarget, publishStatus, runtimeStatus }
