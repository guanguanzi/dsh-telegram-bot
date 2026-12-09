/** Editable plugin configuration schema. */
import z from '@deepseek-ai/schemastery'
import { DEFAULT_TOKEN_REF } from './constants.js'

export const Config = z.object({
  /**
   * Credential reference that holds the bot token. The token itself lives in
   * the credential store (or the matching environment variable for headless
   * deployments); this config only names the reference.
   */
  tokenRef: z.string().default(DEFAULT_TOKEN_REF).volatile(),
  /** Whether the Telegram runtime should poll while this profile runs. */
  enabled: z.boolean().default(true).volatile(),
  /** Language of the bot's Telegram messages. */
  language: z.string().default('en').volatile(),
  /**
   * Telegram user ids or @usernames allowed to talk to the bot.
   * Empty means nobody, except the one-time setup hint described below.
   */
  allowedUsers: z.array(z.string()).default([]).volatile(),
  /**
   * Telegram chat ids or @channelnames the bot may answer in.
   * Empty means private chats only.
   */
  allowedChats: z.array(z.string()).default([]).volatile(),
  /**
   * Chat id (or @channelname) that gets lifecycle notices such as "Telegram
   * bot enabled". Empty means the private chat of the first allowed user.
   */
  controlChat: z.string().default('').volatile(),
  /**
   * Topic that receives notifications from other components. It is addressed by
   * the alias `notify` (`dsh-telegram-send --to notify`, an agent tool call with
   * `thread: "notify"`, or `ctx.get('telegramTopics').send({ to: 'notify' })`).
   * A numeric thread id pins an existing topic; empty means the topic named
   * `notifyTopicName` in `controlChat`, created on first use.
   */
  notifyTopic: z.string().default('').volatile(),
  /** Name of the notification topic created when `notifyTopic` is empty. */
  notifyTopicName: z.string().default('通知').volatile(),
  /**
   * Monotonic value the Restart button writes. Any settings update restarts the
   * runtime, but this field lets the button request a restart even when every
   * other field is unchanged.
   */
  restartRequest: z.number().default(0).volatile(),
  /**
   * Names for Telegram user ids, shown in session titles
   * ("Telegram-<name>-<task>"). A private chat's id is its user's id; group
   * chat ids may be listed too. Unlisted chats use the name Telegram gives
   * them (a user's first name, a group's title). Wins over `userNamesFile`.
   */
  userNames: z.dict(z.string()).default({}).volatile(),
  /**
   * JSON file with more such names, re-read when it changes, so a list kept
   * elsewhere stays the one source. Empty means none.
   */
  userNamesFile: z.string().default('').volatile(),
  /** Key of the id → name object inside `userNamesFile`; empty means the whole file. */
  userNamesKey: z.string().default('').volatile(),
  /** Working directory for Telegram-created DSH sessions. */
  cwd: z.string().default(process.cwd()).volatile(),
  /** Agent preset mounted for Telegram-created sessions when presets exist. */
  agentPreset: z.string().default('standard').volatile(),
  /**
   * Agent preset for group chats (negative Telegram chat ids) when presets
   * exist. Empty uses `agentPreset`, so a private chat keeps its own mode.
   */
  groupPreset: z.string().default('').volatile(),
  /**
   * Time zone of the people writing to the bot (IANA name such as
   * `Europe/Berlin`). Each prompt's notice says when the message was sent in
   * this zone, and DSH gets it as the prompt's client zone. Empty means the
   * zone of the DSH process.
   */
  timeZone: z.string().default('').volatile(),
  /** Mirror model reasoning deltas into the session topic. */
  showThinking: z.boolean().default(true).volatile(),
  /** Mirror tool calls into the session topic. */
  showToolCalls: z.boolean().default(true).volatile(),
  /**
   * Hide reasoning and tool-call previews in group chats (negative Telegram
   * chat ids). Private chats keep `showThinking` / `showToolCalls`.
   */
  groupQuiet: z.boolean().default(true).volatile(),
  /**
   * Also show turns started outside Telegram (Web UI, scheduled tasks, other
   * plugins) in the topic bound to their session.
   */
  mirrorTurns: z.boolean().default(true).volatile(),
  /**
   * Also show the prompts other agent sessions send this session (`open_session`,
   * `prompt_session`): briefs written for a model, off by default. Needs
   * `mirrorTurns`.
   */
  mirrorAgentPrompts: z.boolean().default(false).volatile(),
  /**
   * Telegram messages sent while the session's turn runs: `steer` sends them
   * into that turn (the agent sees them at its next step, like a message typed
   * in the Web UI during a turn); `queue` holds them until the turn ends.
   */
  busyMessages: z.union(['steer', 'queue']).default('steer').volatile(),
  /**
   * Where tool approvals and structured questions appear. `both` shows them in
   * the Web UI and in the bound topic at the same time, and the first answer
   * wins; `telegram` keeps the Telegram answerer terminal, so the Web UI shows
   * no card while a Telegram-started turn asks.
   */
  interactive: z.union(['both', 'telegram']).default('both').volatile(),
  /**
   * Mask recognized credentials before they are posted: mirrored Web prompts
   * and the Telegram summary of a typed question answer. Display only — the
   * session, the model and the Web UI keep the original text.
   */
  maskSecrets: z.boolean().default(true).volatile(),
  /**
   * Hide a typed question answer in the Telegram summary instead of repeating
   * it under the question. The answer still reaches the session; the user's own
   * message stays in the chat.
   */
  maskAnswers: z.boolean().default(true).volatile(),
  /**
   * How voice messages, audio files and round video messages are turned into
   * text: `dsh` uses the DSH speech-to-text service (decoded with ffmpeg),
   * `command` runs `transcribeCommand`, `off` passes only the file.
   */
  transcriber: z.union(['dsh', 'command', 'off']).default('dsh').volatile(),
  /** Language hint for the DSH speech-to-text service; empty uses its setting. */
  transcribeLanguage: z.string().default('').volatile(),
  /**
   * Program and arguments for `transcriber: command`, run without a shell.
   * `{file}` is replaced by the recording's path (appended when absent); the
   * transcript is read from stdout.
   */
  transcribeCommand: z.array(z.string()).default([]).volatile(),
  /** ffmpeg program used to decode recordings for the DSH service. */
  ffmpegPath: z.string().default('ffmpeg').volatile(),
})

