# dsh-telegram-bot · 中文汉化版

> 这是 [soffits/dsh-telegram-bot](https://github.com/soffits/dsh-telegram-bot)（MIT）的中文汉化分支：
> 机器人发给你的 Telegram 消息、命令菜单、以及 DSH 里的「设置 → Telegram」页面都支持中文。
> 英文说明见 [README.md](README.md)。

Telegram 客户端插件：把一个 DSH profile 接到 Telegram 机器人上，Web 界面和 Telegram 用同一批 DSH 会话。

## 安装

最稳的方式是固定一个 commit：

```bash
npx @deepseek-ai/dsh plugin --profile web add github:guanguanzi/dsh-telegram-bot#<commit>
```

也可以从本地 clone 安装（改完代码刷新页面即可，无需重装）：

```bash
git clone https://github.com/guanguanzi/dsh-telegram-bot.git
npx @deepseek-ai/dsh plugin --profile web add /absolute/path/to/dsh-telegram-bot
```

装好后重启一次 `dsh web`，再打开 **设置 → Telegram**。

## 开启中文

有两处语言设置，互相独立：

| 设置 | 位置 | 作用 |
| --- | --- | --- |
| 机器人语言 | 设置 → Telegram → 机器人语言 → 中文 | 机器人所有 Telegram 消息、按钮、命令菜单 |
| 界面语言 | 设置 → 通用 → 语言 → 中文 | 「设置 → Telegram」这个页面本身的文案 |

- 机器人语言存的是 `language: zh`，切换后机器人会重启并重新发布中文命令菜单（Telegram 按客户端语言选择菜单）。
- 界面语言用的是 DSH 客户端内置的 `zh`，插件只注册字典，不新增语言包。
- 两者可以不同，比如界面用中文、机器人用英文。

## 使用前准备

- DSH `0.2.1-rc.2` 或更新，Node.js 22+。
- 在 [@BotFather](https://t.me/BotFather) 建一个机器人，拿到 token。
- BotFather 里开启 **Threaded mode**；在机器人聊天里开启 **Topics**；不要打开
  **Disallow users to create new threads**。
- 第一次给机器人发消息时，它会进入设置模式并把你的 user id / chat id 发给你（中文），
  把 user id 填进 **设置 → Telegram → 允许的用户**，再按「重启机器人」。

## 和上游的差异

功能与上游 `0.18.1` 一致，差别只在本地化：

- `src/app.js`：`tr()` 增加第三个中文参数（242 处调用），`botLanguage()` 支持 `zh`。
- `src/constants.js`：新增 `BOT_COMMANDS_ZH` 中文命令菜单，命令名保持英文，只翻描述。
- `src/client.js` / `client.js`：新增与 `en`/`ru` 键完全一致的 `zh` 字典，注册到
  `ctx.locale.register(NS, 'zh', zh)`（`zh` 是 DSH 内置语言，**不要**再 `addLanguage`）。
- `locale/zh.json`：插件页标题与描述。
- `test/zh.test.js`：中文冒烟测试（`/start`、命令菜单、审批按钮、英文不回归）。
- 包名改为 `@guanguanzi/dsh-telegram-bot-zh`，版本从 `0.19.0-zh.1` 起；`row id`、设置命名空间
  `NS`、`tokenRef` 都还是 `telegram-bot` / `TELEGRAM_BOT_TOKEN`，所以已有的 token 和配置可以直接沿用。

实现细节、翻译约定、验收记录和上游合并注意事项见 [docs/zh-localization.md](docs/zh-localization.md)。

## 已知限制

- **本汉化版和上游版二选一**：同一个 bot token 不能被两个插件同时轮询，会互相抢 `getUpdates`。
- 想和上游并存，必须同时改：`package.json` 的 `name`、`src/constants.js` 的 `name`、
  `cordis.patch.yml` 的 id、`src/client.js` 的 `NS`，以及 `tokenRef`（否则两个插件抢同一个机器人）。
- 机器人消息里的命令名（`/new`、`/sessions` 等）、参数名、模型 id、URL 保持英文，方便直接输入。
- 上游新增文案时，未翻译的字符串会自动回退英文，功能不受影响。
- 上游合并冲突集中在 `src/app.js`、`README.md`、`package.json`，见 [MAINTAINING.md](MAINTAINING.md)。

## 升级与回滚

```bash
# 换成新的 commit
npx @deepseek-ai/dsh plugin --profile web add github:guanguanzi/dsh-telegram-bot#<new-commit>

# 回滚到上游 npm 版
npx @deepseek-ai/dsh plugin --profile web add @soffits/dsh-telegram-bot@0.18.1
```

`row id` 不变，`allowedUsers`、token 等配置会自动继承。

## 测试

```bash
npm install
npm test
```

## 许可证

MIT，原作版权归 Boobaw、Sakina 与 soffits 所有，见 [LICENSE](LICENSE) 与 [CREDITS.md](CREDITS.md)。
