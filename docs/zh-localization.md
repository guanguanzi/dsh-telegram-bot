# 中文汉化实现说明

本分支（`zh`）在 [`soffits/dsh-telegram-bot`](https://github.com/soffits/dsh-telegram-bot) 0.18.1 的基础上加入简体中文；这套汉化已随上游 0.19.0 合并（contributed by @guanguanzi）。fork 之后又加入了群聊、会话模式选择器等增强，因此不再与上游功能一致。

## 两层语言设置

| 设置 | 位置 | 存在哪里 | 作用 |
| --- | --- | --- | --- |
| 机器人语言 | 设置 → Telegram → 机器人语言 | profile 的 `language: zh` | 机器人发出的所有 Telegram 消息、按钮、命令菜单 |
| 界面语言 | 设置 → 通用 → 语言 → 中文 | DSH 客户端 locale 偏好 | 「设置 → Telegram」页面本身的文案 |

两者互相独立：可以界面中文、机器人英文。机器人语言切换后会重启运行时并重新发布命令菜单。

## 改动文件

| 文件 | 内容 |
| --- | --- |
| `src/app.js` | `tr(en, ru, zh)` 增加第三个参数（242 处调用全部补齐）；`botLanguage()` 接受 `en` / `ru` / `zh`，其他值回退 `en`；`publishCommands()` 同时处理 `ru` 和 `zh` 的 `language_code` 菜单 |
| `src/constants.js` | 新增 `BOT_COMMANDS_ZH`（19 条，命令名不变，只翻描述）并导出 |
| `src/client.js`、`client.js` | 新增 `zh` 字典（54 个键，与 `en` / `ru` 完全一致）；`ctx.locale.register(NS, 'zh', zh)`；机器人语言下拉加「中文」；`asLanguage()` 统一归一化 |
| `locale/zh.json` | 插件页的标题与描述 |
| `test/zh.test.js` | 5 个用例：`/start` 与菜单、未知命令/空主题提示、setup 模式保留 `<code>` id、审批按钮、英文不回归 |
| `test/zh-client.test.js` | 2 个用例：bundle 注册 id、设置页 `zh` 字典与只注册 `ru` 语言包 |
| `README.md` / `README.en.md` | 中文主自述文件与英文版；`README.zh.md` 是指向中文版的短跳转 |
| `CHANGELOG.md`、`CREDITS.md`、`MAINTAINING.md` | 版本说明、译者署名、本文件对应的维护约定 |

## 机器人消息的写法

```js
tr('Send a message to continue this session.', 'Отправьте сообщение…', '发送一条消息继续这个会话。')
```

规则：

- 中文作为第三个参数；没给中文的旧代码自动回退英文，不会报错。
- 模板字符串里的 `${...}` 插值必须与英文完全一致（数量、顺序、表达式）。
- `<code>`、`<b>`、`<i>`、`<blockquote>`、`<a href>` 等 HTML 标签必须保留并配平，中文文案里不要出现裸的 `<` / `>` / `&`。
- 命令名（`/new`）、参数名、模型 id、URL、`[SILENT]` 这类控制标记不翻译。
- 日志、错误码、JSON 字段不翻译。

## 命令菜单

`BOT_COMMANDS_ZH` 只翻译 `description`，`command` 保持英文（Telegram 只接受小写字母、数字、下划线）。`publishCommands()` 会：

1. 用默认 scope 发布当前语言的菜单；
2. 对 `ru` 和 `zh` 分别发布对应 `language_code` 的菜单，另一种语言则删除。

Telegram 客户端按用户自己的界面语言选择菜单，所以中文用户看到中文描述，英文用户仍看到英文。

## 设置页字典

`zh` 是 DSH 客户端**内置**语言（`LOCALE_IDS = ['zh', 'en']`，label「中文」），因此：

```js
const offZh = ctx.locale.register(NS, 'zh', zh)
```

**不要**调用 `ctx.locale.addLanguage({ id: 'zh' })`，会抛 “locale already registered”。`ru` 才是插件自己 `addLanguage` 注册的。

改完 `src/client.js` 后必须同步产物：

```bash
cp src/client.js client.js
cmp src/client.js client.js
```

## 测试与验收

```bash
npm install
npm test     # 193 个用例，其中 7 个与中文相关
```

2026-12-03 的验收记录：

- `npm test`：173 pass / 0 fail；
- AST 检查：242 处 `tr()` 全部有中文参数，占位符与 HTML 标签零差异，无与英文相同的条目；
- 设置页字典：54/54 键一致，`zh` 注册成功，只有 `ru` 被 `addLanguage`；
- 线上机器人（`language: zh`）：`getMyCommands` 的 default 与 `zh` 菜单均为 19 条中文描述，`ru` 菜单已清空；
- `~/.dsh/telegram/status.json`：`state: running`、`commandsLanguage: zh`、`lastOutcome: allowed`。

## 与上游同步

按 `MAINTAINING.md` 的合并流程：

```bash
git fetch upstream
git switch zh && git merge upstream/main
npm install && npm test
```

上游 0.19.0 带来本分支的汉化时，所有改动我们都已经具备（或属于上游专用的包名和版本），所以那一次用 `-X ours` 合并；之后按正常合并处理。注意 fork 的 loader id 和 `plugins.bundle.config` key 必须保持 `@guanguanzi/dsh-telegram-bot-zh`（`test/client-id.test.js` 会检查）。

冲突通常集中在 `src/app.js`（`tr()` 调用处）、`README.md`、`package.json`。合并后逐项检查：

1. 新增文案是否带中文第三参数（没有也能跑，回退英文）；
2. `client.js` 与 `src/client.js` 是否一致；
3. `test/zh.test.js`、`test/zh-client.test.js` 是否通过。

## 已知限制

- 只想要中文、不需要额外功能：直接用上游 `@soffits/dsh-telegram-bot@latest`（0.19.0 起自带中文）。本 fork 与上游二选一：同一个 bot token 不能被两个插件同时轮询。
- 若要与上游并存，需同时修改包名、`src/constants.js` 的 `name`、`cordis.patch.yml` 的 id、`src/client.js` 的 `NS` 和 `tokenRef`。
- 机器人消息里的命令名、参数、模型 id、URL 保持英文，方便直接输入。
