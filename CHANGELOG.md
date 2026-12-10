# Changelog

## 0.22.0-zh.1

通知主题：其他程序不必再先查到 thread id。

- `notify` 发送目标：`dsh-telegram-send --to notify`、`telegram_send` 工具的 `thread: "notify"`、以及 `ctx.get('telegramTopics').send({ to: 'notify' })` 都落到机器人自己的通知主题——`notifyTopic` 指定的主题，或 `controlChat` 里名为 `notifyTopicName`（默认「通知」）的主题，第一次发通知时自动创建。
- 通知主题被删掉后再发会自动重建：发送失败于已删除的主题时忘掉旧 id、重新建一次再发。
- 解析结果发布到 `$DSH_HOME/telegram/notify.json`，机器人不在时直连 Bot API 的脚本也能照它投递。
- 文档：两个 README 增加「通知主题（`notify`）」一节、配置表两行，以及跨 DSH_HOME 调用的写法。
- 测试：197 通过（193 之前），新增 `test/notify-topic.test.js`。

## 0.21.2-zh.1

Merge upstream 0.19.0. No behaviour change for the fork.

- Upstream 0.19.0 ships the Chinese localization contributed from this fork. The fork keeps its own package name (`@guanguanzi/dsh-telegram-bot-zh`), so its loader id and `plugins.bundle.config` key stay as they are.
- Docs: upstream speaks Chinese since 0.19.0, so the READMEs point users who only want Chinese at `@soffits/dsh-telegram-bot@latest`; the merge and localization notes no longer claim 0.18.1 parity and use the `zh` branch.
- Tests: 193 passing (192 before), including a check that the bundle settings slot key equals the package name.

## 0.21.1-zh.1

Member-id setup and quieter groups. The Chinese localization is unchanged.

- `/id` before the allowlist: in an allowed group, a member who is not yet in `allowedUsers` can send `/id` and receive their user id, the chat id and the topic id. No session is created, and a chat that is not allowed still gets no response; this gives the owner the id they need to add the member.
- Quiet groups: `groupQuiet` now also hides the `⏳ Generating…` placeholder and the steer acknowledgement (`👀` reaction or `↪️ Sent to the running turn.`), besides reasoning and tool calls. Quiet groups get the finished answer whole; private chats keep `showThinking` / `showToolCalls` and the steer acknowledgement.
- Tests: 192 passing (190 before), including the pre-allowlist `/id` reply and the quiet-group steer/placeholder checks in `test/no-topics-chat.test.js`.

## 0.21.0-zh.1

Session-mode picker for new Telegram sessions. The Chinese localization is unchanged.

- Workspace flow: after choosing a workspace, the session picker has a **Session mode** row. It lists the deployment's Agent presets (broken declarations omitted) and remembers the choice for that chat; **New session** then mounts it. Without a choice, `groupPreset` (group chats) or `agentPreset` (private chats) remains the default.
- Session menu: the session controls panel has a **New session mode** row. Picking a mode there changes what `/new` uses next.
- `/new` reuses the last picked mode; existing sessions keep the preset revision they started with.
- Tests: 190 passing (188 before), including the workspace-flow and menu pickers in `test/no-topics-chat.test.js`.

## 0.20.0-zh.1

Group chats without topics, approvals on both surfaces, and quieter groups. The Chinese localization is unchanged.

- Group chats without topics: a plain group (no forum topics) becomes one session slot. The bot asks for the workspace once, then every message goes to that session; `/new`, `/sessions` and `/workspace` work, while `/rename`, `/topic` and `/fork` say they are not supported. `groupPreset` mounts a preset for group chats (empty falls back to `agentPreset`), and `groupQuiet` (default on) hides reasoning and tool calls there; private chats keep `showThinking` / `showToolCalls`.
- Approvals and questions on both surfaces: `interactive: 'both'` (default) shows a pending tool approval or `ask_user_question` in the Web UI and in the topic, and the first answer wins; the topic message is edited with the Web outcome. `interactive: 'telegram'` keeps the old Telegram-only behaviour.
- Credential masking: text mirrored from the Web UI and question answer summaries mask recognized credentials (`sk-…`, `ghp_…`, `AIza…`, `AKIA…`, `xoxb-…`, JWTs) before they are posted; `maskSecrets` and `maskAnswers` (both default on) control it. Sessions, the model and the Web UI keep the original text.
- CI: the publish workflow runs `npm test` before publishing, and `-zh.N` tags publish as npm `latest`.
- Tests: 188 passing (173 before), including `test/no-topics-chat.test.js` and `test/interactive-both.test.js`.

## 0.19.0-zh.1

Chinese (zh) localization of the fork's 0.18.1 behaviour. Nothing changes for `en` and `ru` profiles.

- Bot messages: every `tr()` call in `src/app.js` (242 sites) takes a third Chinese argument, and `botLanguage()` accepts `language: zh` besides `en` and `ru`. Untranslated strings still fall back to English.
- Command menu: `BOT_COMMANDS_ZH` in `src/constants.js` keeps the command names and translates the descriptions; `publishCommands()` also publishes `language_code: zh` and deletes that menu when another language is selected.
- Web settings page: `src/client.js` (and its copy `client.js`) gains a `zh` dictionary with the same keys as `en` and `ru`, registered with `ctx.locale.register(NS, 'zh', zh)` — `zh` is a DSH built-in client locale, so no `addLanguage` call. The bot-language picker offers 中文, and `language` is normalised through one `asLanguage` helper.
- `locale/zh.json` carries the plugin page title and description.
- Docs: the main `README.md` is now Simplified Chinese (English in `README.en.md`), and `docs/zh-localization.md` records the implementation, translation rules and acceptance checks.
- npm: published as `@guanguanzi/dsh-telegram-bot-zh@0.19.0-zh.1`.
- `test/zh.test.js` covers `/start`, the command menu, an approval prompt and the English fallback.
- Package: renamed to `@guanguanzi/dsh-telegram-bot-zh`; the loader row id, settings namespace and `tokenRef` stay `telegram-bot` / `TELEGRAM_BOT_TOKEN`, so existing profiles keep their token and settings.

## 0.18.1

- The `telegram_send` description and the `dsh-telegram-send` help text the model reads no longer name the harness, so they read the same on any harness.

## 0.18.0

- Extensions: another plugin can read each incoming message before the bot does, rewrite or refuse each Bot API call into a chat, keep a chat to finished messages without live drafts, and add slash commands, through `telegramTopics.extend()` (README, "Extensions"). The fake Host and Bot API the tests use are exported as `@soffits/dsh-telegram-bot/testing` for extensions' own tests.
- Lumigram encrypted chats moved out into their own plugin, [dsh-lumigram-pgp](https://github.com/soffits/dsh-lumigram-pgp), built on these extensions: `lumigram-cli/`, `/pgp` and the `lumigramProgram`, `lumigramKeyFile` and `lumigramPassphraseFile` settings are gone from this one. Move those three settings to the new plugin's row; its README says how.

## 0.17.0

- Encrypted private chats with Lumigram users: their key message is answered with the bot's, their encrypted texts and files are decrypted before they reach the session (marked, with whether the signature checked out), and everything the bot sends there leaves as Lumigram's OpenPGP messages and media, or not at all. `/pgp` shows the state, the safety code and marks a key verified. Built on Lumigram's own OpenPGP library through `lumigram-pgp` (`lumigram-cli/`); off until `lumigramProgram` and `lumigramKeyFile` are set.

## 0.16.0

- `/stop` keeps the messages the agent has not seen yet, as the Web UI's stop button does, and they get a turn of their own; it used to drop them, including one sent a moment before the stop. `/clear` still drops them. The bot's own queue (`busyMessages: queue`) is kept the same way.
- A Telegram message that DSH took out of the inbox for a step and then dropped, because the turn was stopped or failed before that step opened, is handed to the agent again with its text, sender and zone. DSH 0.2.3 returns such messages itself; there they are still pending and nothing is done. One lost twice is not retried: the topic is told it did not reach the agent.

## 0.15.1

- The shared helpers now come from `@soffits/dsh-plugin-sdk` (its `/channel` part), which replaced `@soffits/dsh-channel-core`; nothing else changed.

## 0.15.0

- A goal started outside Telegram now gets the same goal panel as one started in the topic, posted when its first round is mirrored and edited in place as the goal changes. The round's driver prompt is no longer posted. From upstream 0.4.1, ported onto the fork's mirror.

## 0.14.2

- Session handling (resolving, creating and claiming a topic's session, unarchiving, steering prompts, recording notes, reading answers, titles and workspaces), the outbox spool, the subagent status card and `/agents` now come from `@soffits/dsh-channel-core`, shared with the Matrix bot, instead of a copy.
- A steered message the session already holds is never handed to DSH again, also when it is plain text.
- The outbox no longer keeps polling when the bot stops while it is starting.

## 0.14.1

- The answer, silent marker, model, voice and sender logic now comes from `@soffits/dsh-channel-core`, the package shared with the Matrix bot, instead of a copy in each bot.

## 0.14.0

- Merged upstream 0.4.0. A round of a goal created outside Telegram is shown in the topic as `🎯 Goal · N` when `mirrorTurns` is on, with its answer; rounds of goals started from the topic keep their own panel. From upstream, ported onto the fork's mirror.

## 0.13.0

- Action buttons: a topic send (`dsh-telegram-send --action <id>=<label> --action-event <channel>`, or `actions` on the `telegramTopics` service) puts inline buttons under its text, and the first press by an allowed person (only the `--action-user` ids when given, before `--action-expires`) is emitted for dsh-cron-jobs as that event with the sender's data, the button and who pressed as a `telegram-user` principal; the buttons then show the outcome. Buttons are kept in `$DSH_HOME/telegram/actions.json`, so a press works after a restart. Built beside the tool-approval buttons, which stay in memory because they belong to one running turn.

## 0.12.6

- A live answer is no longer held up by reasoning and tool-call edits: while an answer edit is queued or in flight those edits are skipped, and a burst of tool calls becomes one edit. After a Telegram 429 the topic's send rate recovers on its own after a few good calls, instead of staying at the slow spacing. The status file records the last rate limit. From upstream.

## 0.12.5

- Picking a model or effort in a topic switches only that topic's session. It used to go through the Web UI's model picker, which also saves every pick as the default for new sessions, so a switch in one chat changed the model every other new session started on. The model is still checked with the host before the switch, and `/new` in the topic still starts on the topic's pick.

## 0.12.4

- A session's title in a topic message, a forked session or a session list is read from the session each time, not from the copy the bot stored when it bound the topic, so a renamed session shows its new name.

## 0.12.3

- Prompts that another agent session sends a bound session (`open_session`, `prompt_session`) are no longer mirrored into its topic: they are briefs written for a model, and they landed in people's chats as "From agent session …". Prompts a person typed in the Web UI and scheduled-task prompts are still shown. Set `mirrorAgentPrompts` to bring the agent prompts back.

## 0.12.2

- Telegram's flood control no longer drops files and messages. When Telegram answers 429, the bot waits as long as it asks (up to 15 minutes for a new message or file, 3 for edits) instead of giving up when `retry_after` is over 60 s or after three tries, and every other call to that chat waits for the flood control to end instead of hitting it again; "typing…" is skipped meanwhile. Before, a presented file could vanish without a trace, since the "Could not send" note went through the same limited path.
- The live tool-call line is cut by the characters it shows, not its HTML, so its `<code>` tags stay whole and Telegram no longer rejects it with "can't find end tag".

## 0.12.1

- The one-time title migrations are gone: the bot no longer rewrites every bound session's title when it connects, no longer retitles sessions named after the sender line or context blocks of versions before 0.6.2, and no longer reads the `TG · <topic>` and `<topic> · <task>` title forms of earlier versions. Every bound session had already been moved to `Telegram-<person>-<task>`; a changed person label now reaches a title the next time its session is used.

## 0.12.0

- A send's copy in the bound session no longer starts with a `[Sent to the Telegram topic … by …]` line: its text is what was sent, and the sender and topic are metadata (`principal`, with the topic as `principal.chat`; a send that names no sender gets an `external` principal). The model reads them through dsh-message-context 0.3 or later.
- `dsh-telegram-send` and the `telegramTopics` service send audio, voice messages (`--voice` / `asVoice`), video and GIFs with Telegram's own players instead of as documents, take `--format html|plain` (`format`) besides the default Markdown, and send silently with `--silent` (`silent`).
