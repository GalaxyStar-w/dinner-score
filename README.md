# 🍽 Avalon 3.0 免费晚餐争夺战 · 计分系统

基于规则书《Avalon3.0 免费晚餐争夺战》实现的半自动计分 Web 应用。
线下实际玩牌，应用负责规则解释、抽卡、技能结算、榜单计算。

**生产访问**：https://dinner-score.pages.dev
**本地开发**：`npm run dev`

---

## 目录

- [游戏规则速览](#游戏规则速览)
- [核心玩法对照](#核心玩法对照)
- [技术栈](#技术栈)
- [本地开发](#本地开发)
- [目录结构](#目录结构)
- [架构设计](#架构设计)
- [部署到 Cloudflare Pages](#部署到-cloudflare-pages)
- [局域网分享给其他人](#局域网分享给其他人)
- [其他项目复用这套部署流程](#其他项目复用这套部署流程)
- [常见问题与调试](#常见问题与调试)

---

## 游戏规则速览

10 位左右玩家通过 4 个小游戏 + 3 轮技能拍卖，争夺"晚餐积分卡"。
最终**总积分前 4 名**为【盛宴享受者】（免费吃），其余为【盛宴供应者】（请客）。

### 晚餐积分卡（共 54 张）

| 卡面 | 积分 |
|---|---|
| A | 1 |
| 2–10 | 数字本身 |
| J / Q / K | 15 |
| Joker（红/黑）| 20 |

### 阶段时间线

```
准备 → 原始财富 → 拍卖Ⅰ → 游戏A → 拍卖Ⅱ → 游戏B → 拍卖Ⅲ → 游戏C → 游戏D → 技能发动 → 最终结算
```

### 四个小游戏

| 阶段 | 游戏 | 奖励规则 |
|---|---|---|
| 原始财富 | 2 个小游戏拼盘 | 玩家自行录入每人抽几张 |
| A | 你还认得 ta 吗 | 3 队共 4 题，每题正确 → 该队每人抽 1 张 |
| B | Yes or No（竞速） | 第 1 名 **每人 3 张**、第 2 名 **每人 1 张**、第 3 名 0 张 |
| C | 真假演说家 | 按真演说家被淘汰轮次分配，见下表 |
| D | 表情包猎手 | 每玩家每 1 个表情 +1 张 |

**游戏 C 奖励表**

| 情形 | 真演说家 | 仍在线假演说家 | 庭审团 |
|---|---|---|---|
| 真在第 1 轮淘汰 | 0 | 每人 1 | 0 |
| 真在第 2 轮淘汰 | 0 | 每人 2 | 0 |
| 真在第 3 轮淘汰 | 0 | **合计 5（自分）** | 0 |
| 真未淘汰 | 3 | – | 每人 2 |

### Bomb Card（贯穿全局）

每人指定一张自己的 bomb card：

- **首次自己抽中**：+5 奖励分，掉落 1 张【晚餐卡】
- **首次被他人抽中**：被指定者**按 bomb 面值**弃手牌（不足则弃完）、bomb + 被弃卡一同回池、掉落 1 张【晚餐卡】
- **仅爆炸 1 次**，多人设同一张卡时，首爆后失效也不再扣

### 三轮技能拍卖（9 个技能）

| 阶段 | 技能 | 角标 | 效果 |
|---|---|---|---|
| **Ⅰ 建立战术优势** | 寄生 | – | 选宿主，宿主抽卡时你同等获得。**代价**：后续技能视为无效 |
| Ⅰ | 增福 | – | 暗选一轮，该轮获胜时三倍获得 |
| Ⅰ | 双选 | – | 每次抽卡改为抽 2 选 1 |
| **Ⅱ 削弱竞对** | 堙灭 | 5 | 选花色，全场该花色最终计 0 分 |
| Ⅱ | 弃点 | 2 | 公示 2 个点数，所有玩家持同点数卡弃入池 |
| Ⅱ | 交易 | 6 | 自选【待交易】卡，与随机对象（顺序随机）依次交换 |
| **Ⅲ 逆转局面** | 均益 | 1 | 指定 3 人，获得其积分的平均值（直接入榜） |
| Ⅲ | 窃贼 | 4 | 从 3 人各抽 1 张入己手 |
| Ⅲ | 神赐 | 3 | 从剩余池抽 3 张入己手 |

**发动顺序**：带角标的技能在【技能发动】阶段按 1→2→3→4→5→6 依次触发。
阶段 Ⅰ 的 3 个技能为被动，在对应时机自动生效。

### 金卡 / 银卡

- 抽到的都是**金卡**
- 技能拍卖**用金卡支付**（可多张组合），找零为**银卡**
- 银卡面值拆分为**合法面值**（A=1 / 2–10 / J/Q/K=15 / Joker=20），如找零 12 → 10+2 两张银卡
- 银卡在所有判定（堙灭按花色、弃点按点数）中**等同金卡**
- 银卡花色继承第一张付款金卡

---

## 核心玩法对照

| 你做什么 | 应用做什么 |
|---|---|
| 线下抽卡 | 系统随机发或手动录入（设置面板切换） |
| 指定 bomb card | 应用追踪 bomb 首次被抽，自动结算 +5 / 扣分 / 回池 / 晚餐卡 |
| 三人组队、报名次、答对题数 | 应用按规则自动转换为抽卡指令并执行 |
| 拍卖谈价 | 录入买家/技能/付款卡/成交价，自动找零 |
| 技能发动 | 按角标顺序提示，配置目标后执行结算 |
| 最终点菜 | 应用列出前 4 名享受者 + 供应者 + 所有晚餐卡 |

---

## 技术栈

- **React 19** + **TypeScript 6**
- **Vite 8**（构建 & 本地热更新）
- **事件驱动引擎**（无第三方状态库，React Context + 自研 GameEngine）
- **Cloudflare Pages**（静态部署）

纯前端，无后端依赖，所有状态在浏览器内存中。

---

## 本地开发

### 初次安装

```bash
cd "/Users/wujiantao/Documents/wjt/个人代码/dinner-score"
npm install
```

### 启动

```bash
npm run dev         # 本地访问 http://localhost:5173
npm run dev:lan     # 开启局域网访问，Vite 会打印 Network 地址
```

### 构建 & 本地预览

```bash
npm run build       # 产物在 dist/
npm run preview     # 用 Vite 本地跑一次生产构建
npm run serve       # 用 Vite 在 0.0.0.0:4173 跑生产构建（供局域网访问）
```

### 类型检查 & Lint

```bash
npx tsc -b --noEmit
npm run lint
```

### 烟雾测试

```bash
# 走完整流程（添加玩家→设 bomb→多游戏→拍卖→堙灭→结算）
npx tsx scripts/smoke.ts

# 验证交易 reducer
npx tsx scripts/smoke-trade.ts
```

---

## 目录结构

```
dinner-score/
├── src/
│   ├── core/                       # 核心规则（不可拔插）
│   │   ├── cards.ts                # Card 类型、金/银卡、面值表、splitChange（找零拆分）
│   │   ├── deck.ts                 # Deck：shuffle/draw/discard/returnToPool/reshuffle
│   │   ├── bomb.ts                 # BombManager：setBomb/markExploded/getBombRecord
│   │   ├── events.ts               # 所有 GameEvent 类型联合
│   │   ├── engine.ts               # GameEngine：dispatch/undo/performDraw/事务边界
│   │   └── scoring.ts              # computeScoreboard / splitFeast（前 4 名 vs 其余）
│   │
│   ├── modules/                    # 可拔插模块（通过 registry 注册）
│   │   ├── registry.ts             # 注册中心：getGameModule / getSkillModule
│   │   ├── games/
│   │   │   ├── original.ts         # 原始财富
│   │   │   ├── gameA.ts            # 作答
│   │   │   ├── gameB.ts            # 竞速
│   │   │   ├── gameC.ts            # 真假演说家
│   │   │   └── gameD.ts            # 表情包猎手
│   │   └── skills/
│   │       ├── stage1/             # 寄生 / 增福 / 双选（被动）
│   │       ├── stage2/             # 堙灭 / 弃点 / 交易
│   │       └── stage3/             # 均益 / 窃贼 / 神赐
│   │
│   ├── state/
│   │   ├── GameState.ts            # 玩家/状态类型 + 计分函数
│   │   └── GameContext.tsx         # React Provider，暴露 engine 和 state
│   │
│   ├── ui/
│   │   ├── App.tsx / App.css
│   │   ├── PhaseController.tsx     # 阶段切换条
│   │   ├── SetupPanel.tsx          # 玩家管理 + Bomb 设置 + 抽卡模式
│   │   ├── GamePanels/             # 每个游戏的配置输入
│   │   ├── SkillAuction/
│   │   │   ├── AuctionPanel.tsx    # 拍卖界面（多卡支付 + 预览找零）
│   │   │   ├── SkillConfigInline.tsx  # 技能目标配置
│   │   │   └── TradeDialog.tsx     # 交易专用弹窗
│   │   ├── SkillActivationPanel.tsx
│   │   ├── ScoreBoard.tsx
│   │   ├── FinalPanel.tsx
│   │   ├── EventLog.tsx            # 细化到卡的日志
│   │   ├── ManualDrawModal.tsx     # 手动抽卡模式弹窗
│   │   └── DrawModalContext.tsx
│   │
│   ├── legacy/                     # 旧代码归档，不再使用
│   ├── main.tsx
│   └── index.css
│
├── scripts/
│   ├── smoke.ts                    # 整套流程集成测试
│   └── smoke-trade.ts              # 交易 reducer 测试
│
├── public/
├── dist/                           # 构建产物（部署上传这个目录）
├── package.json
├── vite.config.ts
└── tsconfig.*.json
```

---

## 架构设计

### 事件驱动引擎

所有状态变化都经过一个 `GameEvent`，由 `engine.dispatch(event)` 处理：

```
UI → engine.dispatch(event) → applyEvent(state, event) → 新 state → 通知订阅者
                           ↘ push 到 eventLog（支持 undo）
```

**为什么这样设计？**

1. **可回放**：把 eventLog 从头重放一遍就能复现任意状态
2. **可撤销**：`engine.undo()` 回滚到上一事务边界
3. **可扩展**：新规则 = 新 event 类型 + 新 reducer case
4. **可观察**：EventLog UI 直接读取 eventLog 渲染

### 事务（Transaction）

一次玩家操作常触发多个事件（抽卡 → bomb 爆炸 → 扣分 → 回池）。
通过 `engine.beginTransaction(label) / commit()` 包裹，`undo()` 会整体回滚。

```ts
engine.beginTransaction('游戏A结算');
for (const ins of instructions) {
  engine.performDraw(ins.playerId, ins.count, 'gameA');
}
engine.commit();
```

### 可拔插模块

**游戏**：`GameModule.play(engine, config) → 抽卡指令`
**技能**：`SkillModule.resolve(engine, playerId, target)`

新增游戏或技能只需写一个模块文件 + 注册到 `registry.ts`。

### 核心与可拔插的分界

- **不可拔插（core/）**：卡面值、金银卡、Bomb 爆炸、牌池、事件流、最终结算公式
- **可拔插（modules/）**：游戏轮次奖励、技能效果

---

## 部署到 Cloudflare Pages

**为什么选 Cloudflare Pages**

- 完全免费（项目数、带宽、请求数均无限）
- 自动 HTTPS
- 全球 CDN，国内访问也快
- 永久 URL：`https://<项目名>.pages.dev`

### 初次部署流程（已完成，记录供复用）

```bash
# 1. 登录 Cloudflare（浏览器授权，一次性）
npx wrangler login

# 2. 在 Cloudflare 创建 Pages 项目（只创建一次）
cd "/Users/wujiantao/Documents/wjt/个人代码/dinner-score"
npx wrangler pages project create dinner-score --production-branch=main

# 3. 构建 + 部署
npm run build
npx wrangler pages deploy dist --project-name=dinner-score --branch=main --commit-dirty=true
```

部署后会同时拿到：
- **生产域名**：https://dinner-score.pages.dev （永远指向最新版本）
- **本次预览**：https://<随机哈希>.dinner-score.pages.dev

### 日常更新（一条命令）

`package.json` 里已配置快捷脚本：

```bash
npm run deploy
```

它等价于 `npm run build && wrangler pages deploy dist ...`。

### 管理 & 回滚

Cloudflare 控制台：
👉 https://dash.cloudflare.com/?to=/:account/pages/view/dinner-score

在这里可以：
- 查看所有部署历史
- 回滚到任一历史版本
- 绑定自定义域名（免费）
- 配置环境变量

### 添加自定义域名（可选）

如果你有自己的域名（比如 `wujt.com`）：

1. Cloudflare 控制台 → Pages → dinner-score → Custom domains → Set up a custom domain
2. 输入 `dinner.wujt.com`
3. 按提示添加 CNAME 记录到你的 DNS 服务商
4. 等几分钟，Cloudflare 自动签发 HTTPS 证书

---

## 局域网分享给其他人

如果只是在同一 Wi-Fi 临时用（没网也能玩），直接用本地服务：

### 方式 A：开发模式（带热更新）

```bash
npm run dev:lan
```

Vite 会打印：
```
➜  Local:   http://localhost:5173/
➜  Network: http://10.x.x.x:5173/
```

把 **Network** 那一行 URL 发给别人。

### 方式 B：生产模式（更快，但要每次构建）

```bash
npm run build
npm run serve
```

然后告诉别人访问 `http://<你的局域网 IP>:4173`

### 查看自己的局域网 IP

```bash
ipconfig getifaddr en0
```

### 注意

- **Mac 防火墙**：第一次可能弹窗"是否允许 Node 接受连接"，选"允许"
- **IP 会变**：换 Wi-Fi 就要重查
- **状态不共享**：每个人浏览器打开是独立一局。如果想所有人看同一局，**只开一台电脑投屏**

---

## 其他项目复用这套部署流程

部署任何纯前端项目到 Cloudflare Pages，流程一致：

```bash
# 1. 确保构建产物在 dist/（或其它目录，下文以 dist 为例）
cd /path/to/your-project
npm run build

# 2. 创建 Pages 项目（只做一次，名字全局唯一）
npx wrangler pages project create <project-name> --production-branch=main

# 3. 首次部署 + 以后每次更新
npx wrangler pages deploy dist --project-name=<project-name> --branch=main --commit-dirty=true
```

**最佳实践**：在 `package.json` 加快捷脚本：

```json
{
  "scripts": {
    "deploy": "npm run build && wrangler pages deploy dist --project-name=<project-name> --branch=main --commit-dirty=true"
  }
}
```

之后每次只要 `npm run deploy`。

### 什么项目适合用 Pages 免费部署

✅ 纯前端（React/Vue/Svelte/HTML+JS）
✅ 静态站点生成器（Astro/Next 静态导出/Hugo）
✅ 单机工具/计分器/作品集
✅ 演示 Demo

需要后端能力的：

- 简单 API / 路由：Pages 自带 Functions（`functions/` 或 `_worker.js`）
- 数据库：Cloudflare **D1**（SQLite）免费额度够个人用
- 多人实时同步：**Durable Objects**，但 DO class 必须定义在独立 Worker，Pages 通过 `script_name` binding 调用（见 `../davinci-code/` 案例）
- 文件存储：**R2**（S3 兼容）
- KV 缓存：**Workers KV**

### 带 Durable Objects 的多人联机项目（参考 davinci-code）

当你需要一个"不只是静态，还要多人实时对战"的项目（如 davinci-code），架构是：

```
浏览器 → Pages（davinci-code.pages.dev）
              ├─ 静态资源：env.ASSETS.fetch()
              └─ /api/*, /ws/*：Pages _worker.js 通过 DO binding
                                  ↓ script_name = "xxx-server"
                          独立 Worker（xxx-server.workers.dev）
                          定义 Room/Game Durable Object class
```

部署三步：

```bash
# 1. 首先部署定义 DO 的独立 Worker
cd server && npx wrangler deploy

# 2. 再部署 Pages（含 _worker.js，通过 script_name 绑定到上面那个 Worker）
cd .. && npm run deploy
```

Pages 的 `wrangler.toml` 必须这样写：
```toml
pages_build_output_dir = "./dist"

[[durable_objects.bindings]]
name = "ROOMS"
class_name = "Room"
script_name = "xxx-server"      # 指向定义了 Room class 的 Worker
```

独立 Worker 的 `wrangler.toml`：
```toml
name = "xxx-server"
main = "worker.js"

[[durable_objects.bindings]]
name = "ROOMS"
class_name = "Room"

[[migrations]]
tag = "v1"
new_sqlite_classes = ["Room"]   # 免费套餐必须用 SQLite-backed
```

**为什么不直接用 `xxx.workers.dev`？** 国内 DNS 对 `*.workers.dev` 有污染，无法正常访问。套在 Pages 域名下（`*.pages.dev` 国内可访问）解决这个问题。

### 踩过的坑

| 错误 | 原因 | 解决 |
|---|---|---|
| `Project not found` | 项目未创建 | 先 `wrangler pages project create <name> --production-branch=main` |
| `You need a workers.dev subdomain` | 未开启子域名 | Cloudflare Dashboard → Workers & Pages 首次进入时设置子域名 |
| `must create a namespace using new_sqlite_classes` | 免费套餐 DO 限制 | 把 `new_classes` 改为 `new_sqlite_classes` |
| `Configuration file for Pages does not support "migrations"` | Pages 不能定义 DO | 把 DO class 放到独立 Worker，Pages 通过 `script_name` 引用 |
| `Durable Objects bindings should specify a script_name` | 同上 | wrangler.toml 的 DO binding 加 `script_name = "xxx"` |
| 国内打不开 `xxx.workers.dev` | DNS 污染 | 改用 Pages（`xxx.pages.dev`）反代 |

---

## 常见问题与调试

### 事件日志

所有操作都在右下角"事件日志"里有详细记录（抽到哪些牌、Bomb 被谁炸、技能影响哪些卡）。遇到"结果不对"先看日志还原。

### 撤销

日志右上角 "↶ 撤销上一操作" 按钮回滚到上一事务边界（一次玩家操作的整体）。

### 手动抽卡模式

设置面板里切换"玩家手动输入 ✍️"。然后每次执行抽卡时会弹窗，让你从剩余牌池中精确点选实际抽到的卡。适合线下用实体牌，应用只做记账。

### 烟雾测试不通过

```bash
npx tsx scripts/smoke.ts
```

跑完若报错，看具体失败断言，大概率是 reducer 改动漏了某个字段。

### 部署后刷新没变化

- 浏览器缓存：硬刷新 `Cmd+Shift+R`
- CDN 缓存：Cloudflare 边缘节点需要几秒同步，等 10 秒后再试
- 部署失败：看 `npm run deploy` 终端输出，或在控制台看部署历史

### 规则有争议

规则书原文为准。本应用实现中的解释决定在 `scripts/smoke.ts` 和 `src/modules/**/*.ts` 的注释里有说明。如果和线下玩家共识不一致，改对应模块即可（架构支持可拔插规则）。

---

## 版本控制（可选）

目前项目未使用 git。如果想加入版本控制：

```bash
cd "/Users/wujiantao/Documents/wjt/个人代码/dinner-score"
git init
git add .
git commit -m "feat: 初始化 Avalon 免费晚餐争夺战计分系统"

# 上传 GitHub（需先在 github.com 创建空仓库）
git remote add origin https://github.com/<你的用户名>/dinner-score.git
git branch -M main
git push -u origin main
```

推到 GitHub 后，还可以在 Cloudflare Pages 控制台把 GitHub 仓库连上——之后每次 `git push` 会自动部署，不需要再跑 `npm run deploy`。

---

## License

个人项目，无许可声明。仅供学习使用。
