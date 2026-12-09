# dsh-telegram-bot

> **中文汉化 + 增强功能版**：基于 [soffits/dsh-telegram-bot](https://github.com/soffits/dsh-telegram-bot)（MIT）。
> 上游从 0.19.0 起已自带中文；本分支保留完整汉化，并增加了群聊、会话模式选择器等增强。English: [README.en.md](README.en.md)。
> 安装本分支：`npx @deepseek-ai/dsh plugin --profile web add @guanguanzi/dsh-telegram-bot-zh`。

> 本项目是 [soffits/dsh-telegram-bot](https://github.com/soffits/dsh-telegram-bot) 的维护分支（更上游是 [Boobaw/dsh-telegram-bot](https://github.com/Boobaw/dsh-telegram-bot)），增加了 `/new`、带工作区选择器的自建主题、双向同步、按 thread id 向主题发送消息，以及回复/引用/转发的上下文。与上游的差异和合并方式见 [MAINTAINING.md](MAINTAINING.md)。

Telegram 客户端插件：把一个 DSH profile 接到 Telegram 机器人上，Web 界面和 Telegram 使用同一批 DSH 会话。

## 演示

首次配置：https://youtu.be/QEeVucfBsWk

包括安装、bot token、白名单、`/start`、`/sessions` 和一次测试对话。

### 开启 Threaded mode

<p align="center">
  <a href="docs/bot-setting.gif">
    <img src="docs/bot-setting.gif" alt="BotFather: Bot Settings → Threaded mode → Enable" width="320">
  </a>
</p>

在 @BotFather 里开启 **Threaded mode**，并保持 **Disallow users to create new threads** 关闭——每个会话的主题由你自己创建。

> 新版 BotFather 把这一项放进了 Mini App：在 Telegram 搜索 @BotFather，点 **Open** 打开小程序，进入 **My Bots → 你的机器人 → Bot Settings → Threads Settings**，打开 **Threaded Mode**。传统的 `/mybots` 内联菜单里没有这一项。

## 功能

- 一个 Telegram 主题对应一个 DSH 会话；Web 和 Telegram 用的是同一个会话。
- 主题由你创建。新建主题后，机器人会先问用哪个工作区，再问是新建会话还是接上该工作区里已有的会话；选好之后，打开主题的那条消息才会真正执行。
- 主题名归你：机器人不会跟着会话标题改主题名，只有你发 `/rename` 才会改。
- DSH 里的会话标题形如 `Telegram-<谁>-<聊的是什么>`，例如 `Telegram-Ana-Plan a weekend trip`，侧栏能看出这条会话来自哪里、是谁的聊天。`<谁>` 取 `userNames` / `userNamesFile` 里给这个聊天用户配置的名字，没有就用 Telegram 的名字；群聊里用群名。最后一段是 DSH 自己的标题模型生成的标题；标题还没生成、或没有配置标题模型时，用主题名代替。没有主题的聊天里用 DSH 标题，没有标题模型时用第一条消息的开头。旧版本产生的标题（`<主题名> · <任务>`、纯主题名）会在机器人启动时迁移成新格式。更早的版本（0.6.1 之前）会把发送者信息、（0.6.2 之前）会把回复/转发上下文放在每条提示词开头，所以有些首条提示词的标题会读成 `Telegram-Ana-[Telegram message from Ana (@ana,`；机器人启动时会扫描一遍所有 DSH 会话，用这个人真正发出的开头重新命名。你自己给会话起的标题不会被改动。
- 重命名主题时会在对应会话里记一条短备注，例如 `Telegram topic renamed: "Old" -> "New" (thread 123)`，之后用旧名或新名搜索历史会话都能找到。
- 机器人为主题创建的会话不会以“空白会话”的形式被别人捡走。DSH 的「新对话」会复用还没跑过任何一轮的会话，所以机器人在创建会话后会立刻起一个空回合，并在任何模型请求之前停掉它。否则，一个还在等第一条消息的主题会话可能被 Web 界面拿去用，那段 Web 聊天又会被镜像回主题里。
- 删除的主题会自动清理：Telegram 对某个主题的任何调用返回 "message thread not found"、`TOPIC_ID_INVALID` 或 `TOPIC_DELETED` 时，机器人会解除这个主题的会话绑定和名字，并记日志。会话本身仍留在 DSH 里。关闭（而不是删除）的主题保留绑定，因为可以重新打开。
- `/workspace` 把当前主题切到另一个工作区：先选工作区，再选新建会话或该工作区里已有的会话。会话的工作目录在创建时就固定了，所以原来的会话不会在这个主题里继续；它留在 DSH 里，之后可以作为已有会话重新绑定。
- 双向同步：在别处（Web 界面、定时任务、其他插件）发起的回合也会出现在该会话的主题里。提示词会带 **From Web** 或 **Scheduled task** 标签（在 Telegram 之外创建的目标的一轮显示为 `🎯 Goal · N`），后面是流式回答。从 Telegram 发出的消息不会回显；插件自己加的上下文（时间、运行时提示）也不会显示。这样的回合运行时，再从 Telegram 发消息会等它结束。这类回合的审批和提问在发起回合的地方回答。可以用 **Show turns from other clients** 关掉这个功能。
- `/sessions` 列出工作区和已有会话，也可以在选中的工作区里新建会话。
- 助手的回答以 Telegram Markdown 流式写进主题。agent 干活时你发的消息（文字、图片、文件、语音、转发、回复）会进入正在运行的那一轮，跟你在 Web 界面里于回合进行中输入消息一样：agent 在下一步看到它，消息上会加一个 👀 reaction（客户端不支持 reaction 时改发一条短提示）。如果回合恰好在消息到达时结束，DSH 会为它新起一轮，回答也会出现在主题里。`/clear` 会清掉 agent 还没取走的 Telegram 消息，但不会停掉当前回答；`/stop` 像 Web 界面的停止按钮一样停掉当前回答，并保留这些消息，agent 会在新回合里回答它们。DSH 0.2.2 及更早的版本里，被某一轮取走、却因为回合在步骤打开前被切断而丢失的消息，会再交给 agent 一次；如果第二次又丢了，主题里会说明并请你重发。设置 `busyMessages: queue` 可以让这类消息等到回合结束再处理。
- agent 在 Web 界面里展示的文件也会进主题：用 `present` 交付的文件、最终回答里的本地图片（`![alt](/path/to/image.png)`），都会按图片（JPEG、PNG、WebP，最大 10 MB）或文档（最大 50 MB）上传，并像 `telegram_send` 消息一样记录。同一轮里已经发到该主题的文件（同会话的 `telegram_send`、`present` 或回答里的图片）不会重复上传。对在别处发起的回合，这个行为跟随 **Show turns from other clients**。
- 从主题里发起或驱动的目标（`/goal` 及其面板），其自动轮次会像 Telegram 回合一样显示在主题里，包括思考、工具调用和最终回答，即使 **Show turns from other clients** 关着也一样。这些轮次的审批和提问在主题里回答（`interactive: 'both'` 时 Web 端也会出现，先答的算数）。
- 主题对应的会话有回合在跑时（不管是 Telegram 发起还是镜像其他客户端），该主题显示 "typing…"。每个主题各显示各的，回合结束、失败或被停止时消失。
- 思考和工具调用以临时消息显示，回答出来后删除。每条工具调用最多两行。
- 子代理会显示在主题里。主题正在展示的回合启动了子代理时，会用一张安静的状态卡列出它们，每个带描述、模型和运行时长，并随着启动/结束原地编辑（✓ 完成，✗ 失败并附原因）。之后启动的子代理（同一轮或另一轮）会加入同一张卡，只要卡上还有在跑的；子代理再启动的子代理列在父级下面。有东西在跑时，这张卡保持在主题最后一条：一旦有消息落到它下面，就静默重发一张并删掉旧副本。约 1.5 秒内的变更合并成一次编辑，运行时长每分钟最多刷新一次，远在 Telegram 的编辑限制之内。全部完成后卡停在原地，下一个子代理会开一张新卡。例如：

  ```
  🤖 3 subagents · 1 running
  ✓ Compare flight prices · claude-opus-5-5 · 2m 14s
  ↳ ✓ Check baggage rules · claude-haiku-4-5 · 41s
  ⏳ Find a hotel near the venue · deepseek-v4-flash · 3m
  ```
- `/agents` 列出该会话正在运行和最近的子代理（最多八个，含嵌套的），带状态、模型、耗时、开始时间，以及最后一条汇报的开头（发给父级的最后一条消息，或最终回答）。它读的是 DSH 保存的会话，所以重启前的子代理也能看到；被重启打断的会显示为 interrupted。
- 模型、推理强度、权限模式和上下文用量的内联控件。模型选择器提供 Web 界面模型选择器里的所有 provider 和模型（先选 provider，再选它的模型，可翻页），并且只切换当前会话：新会话的默认模型保持不变（Web 界面的选择器会把选择存成默认）。面板始终显示会话当前实际运行的模型；`/new` 会用主题里选过的模型开下一个会话，没选过就用默认。
- 工具审批带 **Deny** / **Allow** 按钮。
- 支持 `ask_user_question`：选项、多选、自定义回答和计划审核。
- 在会话主题里发送的文档和图片会存成 DSH 附件并交给 agent。
- 语音消息、音频文件和圆形视频消息会存成文件并转写；agent 拿到转写文本和文件路径，可以拿录音核对可疑的转写。见[语音消息](#语音消息)。
- 每条来自 Telegram 的提示词都会记录谁在何时、何地发送，作为提示词来源上的数据；文本保持发送者写的内容（转发就是被转发的文本）。发送者放在 `principal`，即 DSH 用来表示用户消息背后调用者的字段：`{ kind: 'telegram-user', channel: 'telegram', id: '123', name: 'Ana Silva', username: 'ana', chat: { id, thread, name } }`，其中 `chat` 是聊天、它的主题 thread 和主题名。发送时间和回复/转发的对象放在 `envelope`：`{ sentAt, replyTo?, forwardedFrom? }`，`sentAt` 是 Unix 毫秒（用 Telegram 自己的时间；编辑过的消息用编辑时间），形状就是 [dsh-message-context](https://github.com/soffits/dsh-message-context) 读取的格式。装上那个插件后，模型会在每条消息前看到一行短说明，例如 `[Telegram message from Ana Silva (@ana, user id 123) in "Groceries", sent Mon 2026-03-02 09:41 UTC+01:00]`；读会话日志的脚本也可以直接使用这些字段。Web 界面里输入的消息不受影响。
- 回复、引用和转发会把上下文保留在 `envelope` 里：被回复消息的文本（或只有被引用的部分）、作者和时间；转发还会带来源（人、隐藏账号、群或频道，带消息链接）和原始日期。回复机器人替某个任务、脚本或其他会话发出的消息时，会带上那个发送者、发送日志里的完整文本。被回复的图片或文档也会附上。连续转发的几条消息会合并成一条提示词：第一条的来源放在 `envelope`，后面的各自保留一行 `[Forwarded message from …]`。转发的文本永远不会被当作命令执行。
- 回复脚本、任务、插件或其他会话发进主题的消息（见[向主题发送消息](#向主题发送消息)）时，也会带上完整原文、发送时间、发送会话和任务，即使该主题之后已经换了新会话。
- `/new`、`/workspace`、`/last`、`/agents`、`/goal`、`/rename`、`/topic`、`/fork`、`/clear`、`/stop`、`/restart`、`/status` 和 `/menu`。
- `/goal` 显示当前 DSH 目标和命令提示。`/goal <目标>` 创建或替换目标并立即开始；`/goal edit <目标>` 更新目标并恢复暂停、阻塞或解除的目标；`/goal pause`、`/goal resume`、`/goal clear` 管理当前目标。`/goal <目标>` 和 `/goal edit <目标>` 会用一条新消息替换当前面板，之后的目标变化原地编辑那条消息。面板不会置顶。
- 会话主题里的 `/new` 在同一工作区开一个新 DSH 会话并绑到同一个主题；原会话留在 DSH 里。在 All 里则开一个新的会话主题。
- 一个会话最多绑定一个主题：绑到新主题会释放旧主题。
- `/fork [名字]` 在新的 Telegram 主题里创建 DSH 会话分支；不给名字就用原标题加分支序号。
- 会话选择器里还有 **🔀 Continue in Telegram fork**；自动创建的分支主题以 `(N)` 结尾。
- 从 All 里点 **▶️ Continue in Telegram** 会为该会话开一个新主题；在主题里点则继续用这个主题。旧主题留在 Telegram 里，可以手动删除；不建议从 All 里复用它，因为 Telegram 可能仍会接受发往已删除主题的消息。
- 机器人消息支持英文、俄文和中文。
- bot token 保存在 DSH 凭据库里。

## 环境要求

- DSH `0.2.1-rc.2` 或更新，Node.js 22+。
- 从 [@BotFather](https://t.me/BotFather) 拿到的 Telegram bot token。
- 在 BotFather 里开启 **Threaded mode**，在机器人聊天里开启 **Topics**，并保持 **Disallow users to create new threads** 关闭。

## 安装

从 npm 安装本分支（推荐）：

```bash
npx @deepseek-ai/dsh plugin --profile web add @guanguanzi/dsh-telegram-bot-zh
```

从 GitHub 安装并固定一个 commit（想锁定版本时）：

```bash
npx @deepseek-ai/dsh plugin --profile web add github:guanguanzi/dsh-telegram-bot#<commit>
```

从本地 clone 安装（改代码时用）：

```bash
npx @deepseek-ai/dsh plugin --profile web add .
```

上游版本（0.19.0 起自带中文，但没有本分支的增强功能）：

```bash
npx @deepseek-ai/dsh plugin --profile web add @soffits/dsh-telegram-bot@latest
```

npm 上不带 scope 的 `dsh-telegram-bot` 是更上游的发布版，也没有这些功能。

### 语言

- **机器人语言**（设置 → Telegram）决定所有 Telegram 消息和命令菜单的语言：英文（`en`）、俄文（`ru`）或中文（`zh`）。它按 profile 保存，对整个机器人生效。
- **设置页**跟随 DSH 界面语言（设置 → 通用 → 语言）。界面是中文时，这个页面用中文词典；两个设置互相独立。
- Telegram 按客户端自己的语言选择命令菜单：机器人语言是 `zh` 时，`zh` 菜单会和默认菜单一起发布，和 `ru` 原来的行为一样。
- 术语跟随 DSH 中文界面（会话、主题、工作区、审批、智能体、子代理、目标）。

安装或更新插件后重启一次 `dsh web`，然后打开 **设置 → Telegram**。

## 配置

| 字段 | 含义 |
| --- | --- |
| Bot token | @BotFather 给的 token；保存在凭据库 |
| `tokenRef` | token 的凭据/环境变量名；默认 `TELEGRAM_BOT_TOKEN` |
| `cwd` | Telegram 创建的会话使用的工作目录 |
| `agentPreset` | Telegram 会话挂载的预设；默认 `standard` |
| `groupPreset` | 群聊（Telegram chat id 为负）会话挂载的预设；空表示沿用 `agentPreset`，私聊不受影响 |
| `timeZone` | 给机器人发消息的人所在时区（IANA 名，如 `Europe/Berlin`）；消息时间按它显示，DSH 也会把它作为每条提示词的 client zone，这样 [time-context](https://www.npmjs.com/package/@deepseek-ai/dsh-time-context) 的时钟直接按这个时区读，不用再问模型。空（默认）表示用 DSH 进程的时区 |
| Allowed users | Telegram user id 或 `@用户名` |
| Allowed chats | Telegram chat id 或 `@频道名` |
| `controlChat` | 接收生命周期通知（“机器人已启用”、Threaded mode 警告）的 chat id 或 `@频道名`；空表示第一个允许用户的私聊 |
| `notifyTopic` | 接收外部通知的主题：填数字 thread id 固定一个已有主题；空（默认）表示用 `controlChat` 里名为 `notifyTopicName` 的主题，第一次发通知时自动创建 |
| `notifyTopicName` | 自动创建的通知主题名；默认 `通知` |
| Show model thinking | 用临时消息显示推理过程 |
| Show tool calls | 用临时消息显示工具调用 |
| Quiet groups（`groupQuiet`） | 群聊里隐藏思考、工具调用、“生成中”占位和插入当前回合的提示；默认开，私聊仍按上面两个开关 |
| Show turns from other clients（`mirrorTurns`） | 把 Telegram 之外发起的回合镜像到绑定的主题；默认开 |
| `mirrorAgentPrompts` | 配合 `mirrorTurns`：也显示其他 agent 会话发给本会话的提示词（这些是写给模型看的简报）；默认关。Web 界面输入的消息和定时任务提示词始终显示 |
| `busyMessages` | `steer`（默认）：回合进行中发的消息进入该回合；`queue`：等回合结束再处理 |
| `interactive` | `both`（默认）：审批和提问同时出现在 Web 和主题里，先答的算数；`telegram`：只由 Telegram 应答，Web 端看不到卡片（旧行为） |
| `maskSecrets` | 默认开：镜像到主题的 Web 消息、问答答案摘要里的凭证（`sk-…`、`ghp_…` 等）打码，只影响显示 |
| `maskAnswers` | 默认开：用户在 Telegram 里手输的问答答案，摘要里只显示“（已隐藏）”，不重复原文 |
| `transcriber` | `dsh`（默认）、`command` 或 `off`；见[语音消息](#语音消息) |
| `transcribeLanguage` | DSH 语音转写的语言提示，如 `zh` 或 `en`；空表示用转写服务自己的设置 |
| `transcribeCommand` | `transcriber: command` 时运行的程序和参数 |
| `ffmpegPath` | 解码录音给 DSH 语音转写用的 ffmpeg；默认 `ffmpeg` |
| `userNames` | 会话标题里给 Telegram user id（或群 chat id）用的名字，如 `{ "123456789": "Alex" }` |
| `userNamesFile` | 存更多名字的 JSON 文件，文件变了会重新读取；`userNames` 优先 |
| `userNamesKey` | `userNamesFile` 里 id → 名字对象的键；空表示整个文件就是映射 |
| Bot language | `en`（默认）、`ru` 或 `zh` |
| Enable bot | 启动或暂停 Telegram 轮询 |

语音、名字、`timeZone`、`controlChat`、`busyMessages`、`interactive`、`maskSecrets` 和 `maskAnswers` 这些字段在设置页上还没有控件；在 profile 的 `cordis.patch.yml` 里 `telegram-bot` 行的 `config` 下设置。

## 审批与提问出现在哪些端

从主题里发起的回合，工具审批和 `ask_user_question` 会**同时**出现在 Web 界面和主题里（`interactive: 'both'`，默认）：Web 端有卡片，主题里有按钮，先答的那个算数，另一边会收到结果（主题里的消息会被改写为“🖥 已在 Web 端允许/拒绝/作答”）。

- `next()` 交给 Web 的请求一旦无人应答（没开浏览器），主题里的按钮照常可用，不会误判为“无审批通道”。
- 已知限制：Telegram 先答时，Web 的审批卡片要等用户点一下（点了无副作用，答案会被丢弃）或会话重载才消失——DSH 客户端目前不会收到“已在别处处理”的通知。
- `interactive: 'telegram'` 恢复旧行为：Telegram 独占应答，Web 端在从主题发起的回合里看不到卡片；Web 里发起的回合仍然只在 Web 端问。

凭证掩码：镜像到主题的 Web 提示词、以及问答答案摘要里的 `sk-…`、`ghp_…`、`AIza…`、`AKIA…`、`xoxb-…` 等会被打码（保留前 8 位）；用户手输的答案默认不重复显示。会话、模型和 Web 界面拿到的仍是原文。

token 字段只报告“是否已配置”。通过环境变量提供的 token 不能在页面上覆盖。

## 首次使用

1. 用 @BotFather 建一个机器人，把 token 填进 **设置 → Telegram**。
2. 在 @BotFather 的 **Bot Settings → Threaded mode** 里开启它，保持 **Disallow users to create new threads** 关闭。
3. 打开和机器人的聊天，点机器人名字，开启 **Topics**。
4. 在 **All** 里发 `/start`。白名单为空时，机器人会回复你的 user id 和 chat id。
5. 把你的 user id 填进 **Allowed users** 并点 **Save**。把自己放在第一位：除非 `controlChat` 指定了别的聊天，生命周期通知会发到第一个允许用户的私聊。如果第一项是 `@用户名`，请设置 `controlChat`，因为用户名没有能发消息的 chat id。
6. 新建一个主题并在里面发消息。先选工作区，再选 **New session** 或列表里的已有会话。你的消息会在那个会话里执行。
7. 选完工作区后，会话选择器里会多一行 **会话模式**，可以给这个新会话选 Agent 预设（Standard、自定义预设等）；不选就用 `groupPreset`（群聊）或 `agentPreset`（私聊）的默认。选择会记在这个聊天里，之后 `/new` 也沿用；会话菜单里的「新会话模式」随时可以改。

群成员还没在 **Allowed users** 里时，只要这个群在 **Allowed chats** 里，发 `/id` 会收到自己的 user id、群 id 和 topic id（不会建会话）；把这个 user id 加进 **Allowed users** 就能对话。

在 **All** 里发消息会让 Telegram 为它建一个主题；机器人把它当新主题处理，并询问工作区（如果 Telegram 把消息投递到 All，机器人就在默认工作区开一个新主题）。聊天级命令是例外：`/start`、`/help`、`/sessions`、`/status`、`/menu`、`/id`、`/ping`、`/restart` 在 **All** 里发送、Telegram 又为它建了主题时，机器人会在 **All** 里回答并删掉那个主题；删不掉就留一条短说明。**All** 里的 `/sessions` 仍然会在新主题里打开已有会话，`/fork`、`/last` 等命令照旧。

旧版本绑定的主题在升级后保留会话。

## 没有主题的群聊

普通群（没开 Topics、没升级成 supergroup）没有主题，机器人会**把整个群当成一个会话槽**，不会去创建主题：

- 在群里第一次发消息：机器人问「这个群使用哪个工作区」，选工作区、会话模式，再选新会话或已有会话，这条消息在绑定之后执行。
- 之后群里的每条消息都进这个会话。`/new` 换绑一个新会话；`/sessions` 列出工作区与会话，「▶️ 在 Telegram 继续」把已有会话接到这个群；`/workspace` 换工作区。
- 一个群只有一个会话槽：要并行多个会话就多开几个群，或在群里用 `/sessions` 切换。
- 跟主题有关的命令在这个群里没有对象：`/rename`、`/topic`、`/fork`（以及「🔀 在 Telegram 分叉中继续」按钮）会直接说明不支持。
- 其他行为与主题一致：发送者身份、回复/转发上下文、文件、语音、审批、`/goal`、子代理状态卡照旧；Web 里发起的回合也会镜像到群里。
- 前提是机器人读得到群消息：给机器人管理员权限，或 @BotFather → `/setprivacy` → Disable 之后把机器人移出群再拉回来。然后把群 id（`-100…`）填进 **允许的聊天**，把每个要发言的人填进 **允许的用户**（数字 id 或 `@用户名`），两者都通过消息才进模型。

## 删除主题

- `/topic delete <名字或 thread id>` 删除一个已知主题及其 Telegram 消息。数字目标必须是真实的主题 thread id；大于 2^31 的 id（比如 user id）会被拒绝。在主题里发 `/id` 可以读到它的 id。
- `/topic wipe` 会先要求确认；发 `/topic wipe confirm` 删除该聊天里机器人已知的所有主题。DSH 会话本身不会被删。

主题在机器人创建它、`/rename` 之后，或 Telegram 报告创建/重命名之后才算“已知”。未知主题无法通过 Bot API 列出。

## 主题故障排查

机器人启动时会检查 `has_topics_enabled` 和 `allows_users_to_create_topics`，写进 `~/.dsh/telegram/status.json`，并在 Threaded mode 关闭或用户不能创建主题时，往控制聊天发一条警告。

正确的配置包含：

```json
"threadedMode": true,
"usersCanCreateTopics": true
```

创建主题是单次操作：网络超时不会重试，因为重试一个 Telegram 已经提交的 `createForumTopic` 会产生重复主题。同一会话的并发打开请求会合并。

私聊主题用 `message_thread_id` 发送。如果 Telegram 返回 "message thread not found"，机器人会用 `direct_messages_topic_id`（Bot API 10 的私聊主题字段）重试一次。Telegram 接受发送却没有返回任何主题字段时，视为未送达，这样已删除的主题会重建，而不是悄悄收到 All 里。

## 向主题发送消息

脚本、定时任务、其他插件和 agent 都可以按数字 thread id（在主题里发 `/id` 查看）往主题里发消息。消息（文本、文件、贴纸）会出现在主题里，同时也记录到绑定该主题的会话中，但不启动回合。记录里的文本只有发送的内容；谁发的、发到哪是来源上的元数据（kind 为 `telegram-post`）：发送者放在 `principal`，定时任务是 `{ kind: 'cron-job', channel: 'cron', id, name, sessionId? }`，DSH 会话是 `{ kind: 'dsh-session', channel: 'dsh', id }`，只给了标签或什么都没给的调用方是 `{ kind: 'external', channel: 'external', id: <label> }`；发到的主题放在 `principal.chat`（`{ channel: 'telegram', id, thread, name? }`）。[dsh-message-context](https://github.com/soffits/dsh-message-context) 0.3 或更新版本会把这段渲染成给模型看的一行（`[Message from scheduled job "Check-in", posted to Telegram "Notify"]`）。绑定会话自己发的消息也一样，所以在这个会话的 Web 界面里能看到同样的图片、文件和贴纸：图片和贴纸（用静态图）记录为图片，其他文件记录为附件。在 Web 界面里，有发送者的记录会由 dsh-message-context 画成那个发送者的消息（任务、会话、外部调用方），在助手一侧；没有它，或记录没有发送者时，DSH 显示自己的 notice 行。0.9 之前写的、没有发送者的记录也显示成 notice 行；0.12 之前的记录文本开头还有一行 `[Sent to the Telegram topic …]`。空闲会话立刻收到记录；忙碌的会话在下一步收到。thread id 属于某个聊天，所以消息会发到机器人见过这个 thread 的聊天（它的绑定或已知名字），而不是最近给机器人发消息的聊天。机器人在任何聊天里都不认识的 thread id 会报错，不会创建任何东西。极少见地，两个聊天有相同 thread id 时，发送会失败，直到调用方指定 `chat`（或 `--chat`）。主题名只是标签，永远不是地址。已知主题没有会话时，会先按 `/new` 的方式建一个（用配置的工作目录和预设，按主题命名）再记录；只有还在选会话的主题会只显示消息，结果里带 `note`。没有会话能接这条记录时，消息仍然发送，结果里带 `recordError`。

机器人也会记住每次发送（`$DSH_HOME/telegram/sent-messages.json`：最近 180 天、最多 1,000 条，文本最多 20,000 字符）。有人回复或引用其中一条时，agent 会拿到完整原文（不管它被拆成几条 Telegram 消息）、发送时间、任务名和发送会话，以及“打开那个会话看更多上下文”的提示。`/new` 之后也有效，即使当前会话从没见过那条消息。

机器人创建主题时、Telegram 报告主题创建/重命名时、以及 `/rename` 时，会学习主题名，用在记录消息的标签和会话标题的占位符里。

### 通知主题（`notify`）

脚本、定时任务和其他插件不必先查 thread id：目标写 `notify`，机器人会用它自己的通知主题——`notifyTopic` 指定的那个，或 `controlChat` 里叫 `notifyTopicName`（默认“通知”）的主题，第一次发通知时自动创建。主题被删掉后再发会自动重建；解析结果写在 `$DSH_HOME/telegram/notify.json`，机器人不在时直连 Bot API 的脚本也能照着投递。

```bash
dsh-telegram-send --to notify --job backup "备份失败"
curl -fsS localhost:8080/health || dsh-telegram-send --to notify "health check failed"
```

跨 profile / 跨 DSH_HOME 调用时，把 `DSH_HOME` 指到运行 tg 机器人的那个 home，spool 才对得上：

```bash
DSH_HOME=~/.dsh dsh-telegram-send --to notify "来自另一个 profile 的告警"
```

在 shell 里使用（不需要 bot token）：

```bash
dsh-telegram-send --thread 12345 "Backup finished"
some-report | dsh-telegram-send --thread 12345 --job nightly-report
dsh-telegram-send --thread 12345 --file /tmp/report.pdf "Monthly report"
```

发送者：`--job <名字>` 指定任务或脚本，`--from-session <id>` 指定 DSH 会话。在 DSH 会话里，`--from-session` 默认取 `$DSH_SESSION_ID`；传 `--from-session ''` 表示不带。`--from <标签>` 是给两者都不是的发送者用的自由标签。发送会话正好是绑定该主题的会话时，不会拿到自己的第二份副本。

长文本会拆成几条 Telegram 消息。每个 `--file` 在文本之后发送，一个文件一条，按类型显示：图片内联，GIF 当动画，音频和视频用 Telegram 播放器，其他作为文档；`--voice` 把 Opus/Ogg 文件当语音消息发。文本是 Markdown，会转换成 Telegram 格式；`--format html` 原样发送 Telegram HTML，`--format plain` 不做转换。`--silent` 静默发送，没有提示音。

命令把请求写进 `$DSH_HOME/telegram/outbox/`，最多等 `--timeout` 秒（默认 30）拿插件的结果。退出码：`0` 已发送，`1` 失败（会打印错误，比如未知 thread id），`2` 参数错误，`3` 仍在队列里（机器人启动后会发）。`--no-wait` 在入队后立即返回。DSH 停止时 spool 会保留请求，所以它是个目录而不是 socket；被重启打断的请求会重发。命令作为包的 `bin` 安装；需要的话把它链接到 `PATH`（profile 里的 `node_modules/.bin/dsh-telegram-send`）。

从其他 Host 插件调用：

```js
const result = await ctx.get('telegramTopics').send({
  to: '12345',                  // 主题的 thread id，或 'notify'
  text: 'Backup **finished**',
  files: ['/tmp/report.pdf'],   // 绝对路径，可选
  from: { job: 'backup', sessionId: 'session-…' }, // 可选；其他发送者用 `label`
  format: 'markdown',           // 可选：'markdown'（默认）、'html' 或 'plain'
  silent: false,                // 可选：没有提示音
  asVoice: false,               // 可选：Opus/Ogg 文件作为语音消息
  actions: undefined,           // 可选：按钮，按下会变成调度器事件（见下）
})
// { chatId, threadId, topic, sessionId, recorded, messageIds, actions? }，未记录时附带 note 或 recordError
ctx.get('telegramTopics').topics() // [{ chatId, threadId, name, sessionId }]：每个聊天里已知的主题，name 可能为 null
```

消息没发出去时 `send` 会 reject。重试也修不了的错误（未知 thread id、主题已删除、文件缺失或过大、没有内容可发、长消息发到一半失败）带 `retryable: false`；其他错误（比如机器人还没运行）值得重试。这个形状正是 [dsh-cron-jobs](https://github.com/soffits/dsh-cron-jobs) 对投递通道的期望，所以 `deliver: { via: telegramTopics, to: 12345 }` 可以把定时任务结果发进主题，并把任务和它的会话作为发送者。

### 操作按钮

发送时可以在文本下面带按钮，按下会作为事件交给 [dsh-cron-jobs](https://github.com/soffits/dsh-cron-jobs)，这样命令任务可以直接处理“是/否”，中间不需要模型（比如在手机上批准一个设备）：

```bash
dsh-telegram-send --thread 12345 --action yes=Approve --action no=Reject \
  --action-event files.pairing --action-data '{"device": "d1"}' \
  --action-user 1000001 --action-expires 2026-01-02T08:45:00Z "A new device wants in. Code 4821."
```

用服务时是 `actions: { buttons: [{ id, label }], event, data, users, expires }`。最多 8 个按钮；id 是短词，label 最多 40 字符。机器人把每个按钮代表什么存在 `$DSH_HOME/telegram/actions.json`（消息里只带 token），所以几小时后、重启之后按下都有效。只有在那条消息上、由允许的用户、且给了 `users` 时只由其中某个 Telegram user id 按下的才有效。第一次被接受的按下会通过 `cronJobs` 服务发出 `event`，带 `{ ...data, action: <按钮 id>, label, by: <principal>, message: { chatId, threadId, messageId }, at }`，其中 `by` 是按下的人，作为 `telegram-user` principal（`{ kind, channel: 'telegram', id, name?, username?, chat }`，就是 dsh-message-context 给发送者用的形状）；按钮会变成一个显示结果的状态（`✓ Approve · Ana`）。过了 `expires` 再按只会标记为过期；调度器没在运行时按下不算数，可以再按。处理事件的一方仍应检查是谁按的：只有给了 `users`，机器人才会拦别人的按下。

从 agent 里：`telegram_send` 工具接受 `thread`（thread id）、`text`、`files`（绝对路径），以及仅在两个聊天共用 thread id 时才需要的 `chat`。调用会话会被记为发送者，且不会收到自己消息的副本。

文本是 Markdown，像助手回答一样转换成 Telegram 格式。不超过 10 MB 的 JPEG、PNG、WebP 作为图片发送，其他文件作为文档（最大 50 MB）。

## 扩展

其他 Host 插件可以改变 Telegram 和会话之间传递的内容：先读每条入站消息、改写或拒绝每个发进聊天的 Bot API 调用、让某个聊天不显示实时草稿、增加斜杠命令。它用 `extend` 注册自己，放在 effect 里，这样插件卸载时自动消失：

```js
export const inject = ['telegramTopics']

export function apply(ctx) {
  ctx.effect(() => ctx.get('telegramTopics').extend({
    name: 'example',
    async inbound(message, context) { /* … */ },
    async outbound(request, context) { /* … */ },
    liveDrafts(chatId) { return true },
    commands: [{ command: 'example', description: { en: 'An example', ru: 'Пример' }, run: async (args, context) => {} }],
  }))
}
```

除了 `name`，每个成员都是可选的。扩展按添加顺序运行，每个看到前一个处理后的结果。

- `inbound(message, context)` 在机器人处理之前拿到允许用户和聊天的每条消息，消息是 Bot API 收到的原样（`context.type` 是 update 类型，`message` 或 `edited_message`）。返回 `undefined` 表示不改；返回 `null` 表示它已处理完（后面什么都不做）；返回 `{ message, marker, files }` 表示机器人该处理另一条消息、在提示词文本前加一行（比如说明它是怎么来的）、以及扩展自己造出来的文件 id 到 `{ [fileId]: Buffer }` 的映射（机器人会从那里下载，保留 15 分钟）。入站扩展抛错会丢掉这条消息，错误记日志。
- `outbound(request, context)` 拿到每个指定了聊天的 Bot API 调用，形如 `{ method, payload }`；文件上传时是 `{ method, payload, file }`，`payload` 是表单字段，`file` 是 `{ field, name, data, contentType }`。返回 `undefined` 表示原样发送；返回同形状的另一个请求就原样发送，且绕过其他扩展。抛错表示拒绝：什么都不发，调用方看到错误，所以被拒绝的消息不会以另一种形式发出去。
- `liveDrafts(chatId)` 返回 `false` 时，这个聊天只收最终消息：没有逐字增长的草稿，没有 “Generating”/“Thinking” 占位，没有工具或子代理卡片，只有 “typing…” 和整条一次性发出的回答（长消息不再按 Telegram 长度切分，由 outbound 扩展决定怎么发）。抛错按 `false` 处理。
- `commands` 往菜单和 `/help` 里加斜杠命令；`run(args, context)` 拿到命令后面的词和带 `chat`、`message` 的 context。机器人自己用的命令名会被拒绝。

`context` 带 `chatId`、`threadId`、`botId`、`language`（`en`、`ru` 或 `zh`）、`signal`、`person`（会话标题用的名字）、`target`（发进这个主题的请求用的主题字段），以及四个函数：`send(request)` 原样发送、绕过 outbound 扩展；`reply(text)` 按常规方式往主题发纯文本（经过 outbound 扩展）；`note(text, summary)` 在主题的会话里记一条备注；`download(fileId)` 返回文件字节。

想拿真实桥接测试扩展：`@soffits/dsh-telegram-bot/testing` 导出 `start(config)`，用假 Host 和假 Bot API 运行插件（`run.host.provided.telegramTopics`、`run.telegram.push(message)`、`run.telegram.calls`）。它把 `DSH_HOME` 指向临时目录，所以要先 import 它。

## 贴纸

发给机器人的贴纸（被回复时也算）会作为图片交给 agent，并附一条说明，写明它的 emoji、贴纸集和 id，以及已经保存的含义（如果有）。静态贴纸原样传递；动画（`.tgs`）和视频（`.webm`）贴纸用 Telegram 的缩略图，视频贴纸没有缩略图时用第一帧（ffmpeg，`ffmpegPath`）。没有缩略图的动画贴纸只传说明。

收到的每个贴纸都会存进贴纸库（`$DSH_HOME/telegram/stickers.json`，预览图在 `sticker-previews/`），以 Telegram 的 `file_unique_id` 为键，并保存再次发送所需的 `file_id`。agent 的 `telegram_sticker` 工具可以这样用：

| 动作 | 作用 |
|---|---|
| `find` | 按保存的含义、emoji、贴纸集名或标题搜索（`query`、`emoji`、`set`、`limit`） |
| `view` | 把某个贴纸显示成图片（`id`） |
| `note` | 保存某个贴纸的含义和使用场景（`id`、`meaning`） |
| `add_set` | 加入一个贴纸集的全部贴纸（`set`：集名或 `t.me/addstickers/` 链接） |
| `send` | 把贴纸（`id`）发进主题（`thread`）；和 `telegram_send` 一样记录到绑定会话和发送日志 |

一个 Telegram 回合如果已经往自己的主题发过贴纸、文件或消息，结束时又没有文本，就什么都不再发，所以贴纸可以就是完整回复。什么也没发、也没有文本的回合，仍然以 **✅ Done.** 结束。

模型通常不能完全不输出文本地结束回合（DSH 把空回答算作失败的 `EMPTY_RESPONSE` 调用，会重试或回退），所以最终回答正好是 `[SILENT]` 时也什么都不发：可以跟在贴纸后面，也可以在 agent 想保持安静时单独使用。可能变成 `[SILENT]` 的文本在流式输出时会先压住，所以这个标记不会出现在主题里。

## 语音消息

语音消息、音频文件和圆形视频消息（被回复或转发时也算）会下载、存成 DSH 文件附件并转写。agent 收到一条说明，带转写文本、是谁转写的、文件存到哪，然后是文件本身。转写失败或关闭时，文件仍会传过去，说明里会写原因。没有附带文本的录音不会加“分析文件”的提示：它的转写就是消息本身。

- `transcriber: dsh`（默认）用 DSH 自己的语音转写服务，也就是 Web 界面语音输入背后的那个（`@deepseek-ai/dsh-experimental-voice-input-bundle` 搭配本地 SenseVoice 之类的 provider）。用它默认的 provider 和语言；`transcribeLanguage` 覆盖 Telegram 这边的语言。录音会用 ffmpeg 解码成 16 kHz 单声道 WAV，所以必须装 ffmpeg（`ffmpegPath`）。
- `transcriber: command` 运行你指定的程序，不经过 shell，比如 Whisper 脚本或云服务客户端。`transcribeCommand` 里的 `{file}` 会替换成录音路径（没有就追加），转写文本从标准输出读取。云服务的密钥放在那个程序的环境变量或 DSH 凭据库里，不要放进插件配置。
- `transcriber: off` 只传文件。

```yaml
- id: telegram-bot
  config:
    transcriber: command
    transcribeCommand: ["/usr/local/bin/transcribe", "--language", "auto", "{file}"]
```

## 插件页

插件页只是信息展示，指向 **设置 → Telegram**，并列出需要手工改的配置文件。用那里的组合包开关启用或停用插件；**Enable bot** 是软暂停，插件仍加载，但停止轮询。

## Headless profile

机器人也可以不依赖 Web 界面运行：

```bash
mkdir -p ~/.dsh/profiles/tg
cd ~/.dsh/profiles/tg
```

`package.json`：

```json
{
  "name": "dsh-profile-tg",
  "private": true,
  "dependencies": { "@soffits/dsh-telegram-bot": "latest" },
  "dsh": {
    "profile": {
      "bundles": ["@deepseek-ai/dsh-base", "@soffits/dsh-telegram-bot"]
    }
  }
}
```

`cordis.patch.yml`：

```yaml
- id: telegram-bot
  name: '@soffits/dsh-telegram-bot'
  config:
    enabled: true
    allowedUsers: ["<user-id>"]
    allowedChats: ["<chat-id>"]
```

安装并运行：

```bash
npm install
printf 'TELEGRAM_BOT_TOKEN=%s\n' '<token>' >> ~/.dsh/.env
chmod 600 ~/.dsh/.env
npx @deepseek-ai/dsh --profile tg
```

不要把 token 写进 `cordis.patch.yml`。

## 安全

- bot token 保存在凭据库里，不在 profile patch 里。
- **Allowed users** 为空时，只在私聊里回一条设置提示，其余不应答。
- 群聊和频道聊天需要出现在 **Allowed chats** 里。
- 不要用同一个 token 跑两个轮询器；Telegram 会返回 `409 Conflict`。
- DSH 插件和 Host 在同一进程里运行，只安装你信任的代码。

## 开发

不需要构建步骤。

```bash
npm install
node --check index.js
node --check client.js
npm test
```

`src/app.js` 是 Host 运行时：Telegram 轮询、主题路由和会话桥接。`src/update-ledger.js` 持久化 Telegram update 游标，`src/admission.js` 使用 DSH 原生会话队列。`src/formatting.js`、`src/state.js`、`src/status.js`、`src/utils.js`、`src/errors.js`、`src/config.js` 和 `src/constants.js` 是支撑层。`src/index.js` 是公开入口；根目录的 `index.js` 是 loader 兼容包装。根目录的 `client.js` 是 loader 兼容的客户端 bundle，`src/client.js` 是客户端源码。`src/message-context.js` 把回复、引用和转发变成 agent 读到的带标签上下文。`src/topics.js` 解析发送目标到 thread id、为私聊主题选择主题字段、检查投递并识别已删除的主题，`src/voice.js` 找出消息里带的语音（解码和转写来自 `@soffits/dsh-plugin-sdk/channel`），`src/outbox.js` 是 `bin/dsh-telegram-send.js` 背后的文件 spool，`src/sent-log.js` 记住已发送的消息以便之后回复，`src/actions.js` 保存操作按钮并把按下变成事件，`src/steer.js` 把消息发进正在运行的回合，`src/stickers.js` 是贴纸库，`src/models.js` 保存模型选择器的回调键和分页（读取会话当前模型和 Web 目录来自 `@soffits/dsh-plugin-sdk/channel`）。插件增加了两个面向模型的工具 `telegram_send` 和 `telegram_sticker`，没有系统提示词文本。

## 许可证

MIT

## 致谢

Markdown 到 Telegram 的格式转换使用 [telegramify-markdown](https://github.com/skoropadas/telegramify-markdown)（MIT）。
