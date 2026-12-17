# Mein Wörterbuch · 全量测试计划（TEST_PLAN.md）

> 触发式/定时执行的穷举测试计划。**任何新会话读本文件即可直接开工**，不依赖历史对话。
> 触发口令：「跑测试计划」（全量一轮）／「测试计划：某模块」（单模块）／定时任务自动触发（需用户明确要求才设）。
> 背景：本应用是纯静态移动优先 Web App（词典 + 3D 卡包 + 语法游戏 + 像素花园），交互路径极多（搜索/翻卡/滑动/音频/录音/画布点按），且有多条 iOS/Android 护栏（键盘顶起 `--kb-lift`、音频会话恢复、双击缩放禁用、Win11 ANGLE smoothstep）。目标是让「真实用户一定会遇到、只是还没遇到」的 bug 提前暴露。
> 项目路径：`D:\d_other\mein-woerterbuch-lab` · Git：`lab` 远程 / `bionic/preview` 分支 · 本地服务：`python -m http.server 8000` → http://localhost:8000
> 视觉验证一律用 390×844 手机视口（`preview.html` 是 iframe 手机框，仅供人眼检查；脚本扫测直接对 `index.html` 做视口仿真）。

## 0. 目标与原则

- **像真实用户一样用**：能点的都点、能输的都输、能开的都开、能关的都要能关、能滑的都要能滑。
- **覆盖率靠 DOM 枚举保证，不靠人脑记忆**——脚本列出所有可点元素，逐个测，漏不掉。
- **渐进式**：一次只做一个模块也完全 OK，进度记在 §5，每次会话接着做，最终收敛到全覆盖。
- **发现即闭环**：真 bug → 修复 → 验证 → 固化成行为钩子 → 标记已验证。
- 本地部署、token 不设限、闲时执行——允许 AI-driven 探索，不追求快，追求扎实。
- **数据红线**（AGENTS.md 规则 1）：测试中严禁全文读取 `vocab.json` / `grammar.json` / `csv/` / `audio/`；需要结构时最多读前 20 行。

## 1. 测试范围清单

### 1.1 页面（每个页面：进入 → 枚举可点元素 → 逐个交互 → 检查报错/白屏/布局）

- [ ] **顶栏 + 公告条**：📻 Podcast 开关、⚙️ Stand 菜单（快捷下拉：🐇语速 / 🌗主题 / 👉左右手 / 🌿皮肤 / 中·EN·Beide 释义语言 / 📊进 Stand 页）、公告条滚动 + 点按隐藏
- [ ] **Podcast 迷你条**：📻 计数、单词/中文显示、⏸️/▶️ 播放暂停、🎛️ 打开播放列表
- [ ] **词典页 view-dict**：聚光卡（🎲 随机词、🔊 单词音频、💬 例句音频）、搜索结果列表渲染、加载更多、筛选坞（ALL/A1/A2/B1/⭐/🔁 chips + 子条 unit/pos、ℹ️ 信息、✖️ 关闭）
- [ ] **搜索（底部导航一体式）**：输入框（德文变音 äöüß/大小写、中文、英文、部分匹配、6 层搜索）、🔍 范围切换（Alles/Nur Wort/Nur Satz/Nur Bedeutung）、✖️ 清空、历史记录（添加/Alle 🔽 展开/Leeren 清空）、键盘弹起时输入框顶起（`--kb-lift`）、临时横幅「Filter pausiert」
- [ ] **Laut Lesen 页 view-practice**：每日进度条（0/15 + 🔥streak）、3D 卡包舞台（⬅️➡️ 轮播、pouch 右拖/点按开包、堆数 ×5、🃏 Swipe-Modus、Karten ×5 尺寸切换、圆点指示）、学习卡（👀 翻面、左滑 🔁/右滑 ✅ 印章、⭐ 收藏、🔊💬 音频、🎤 录音、🗣️ 回放自己的声音、🔁 对比、时间线盒、🧠 记忆 pill）、包结果条（▶️ 自动播放、下一卡、⏭️ 跳过整包）、评分行（⬅️🔁✅➡️）、练习坞（⚡5-Min-Mix、牌组 chips、工具：▶️自动跟读 / 🙈排除已掌握 / 🎁包模式 / 计数器 / ➡️展开更多：⚡自动发音·🎧听力模式·🔀洗牌、ℹ️）
- [ ] **Spiele & Grammatik 页 view-games**：🧠 Gedächtnis-Rettung 横幅、5 个单词游戏（🧩Lückentext / 🎨Der-Die-Das / 🎧Hör-Blitz / 🫧Satz-Puzzle / ✍️Buchstabier-Duell，每个每日 +1❤️ 上限）、🎯 每日任务（0/3）、🏆 成就（0/8）、📘 Grammatik 面板（6 个钻练：🔀Satz-Umbau / 🎯Blitz / ⚡Stammformen / 🔗Präpositionen / 🎙️Phonetik / 📖Spickzettel）、底部坞（🔤Wörter/📘Grammatik 模式切换、单词筛选、语法筛选 + 单元网格、📓Vokabelheft 开关、ℹ️）
- [ ] **花园页 view-garden**：资源 pill（❤️/🌱/季节）、ℹ️、🐾 Katzen-Haus（0/5）、🎵 音乐、🌤️ 天气、🧹 清扫（有脏东西才出现）、⛶ 全屏、画布（点植物/猫 → 问答、↔️ 拖动平移、喂食/浇水快捷气泡）、garden panel
- [ ] **Stand 页 view-stats**：英雄指标（🔥streak / 🎯今日 / ✅已掌握）、30 天热力图（点格子 → 提示、📜Verlauf → 审计弹层）、等级进度条、主题 5 选（Auto/Wald/Café/Sakura/Nacht）、密度 3 选、基础字号 3 选、字体 3 选、音效 AN/AUS、释义语言 中/EN/Beide、⚙️Feintuning 折叠（左右手、词/冠词/句子/提示字号、🐾猫数量滑块 1–10）、冠词色码图例、💾备份（📋复制 / 📥粘贴 / 🔄重载 / 🗑️重置）、🐾Geheimtür 作弊抽屉（❤️+30 / 🌱+10 / 🐱全猫 / 🏆全成就 / 🌧️雨 / 🍂季节 / ⏩+1天 / 🔄回退）

### 1.2 弹层与浮层（每个弹层三条关闭路径都要测：✖️ 按钮 / 点遮罩背景 / 完成或返回动作）

- [ ] podcastModal（🎛️ 播放列表：筛选 chips、单元条、模式 Nur Wort/+Satz、长度 15/30/Alle、🔀 洗牌、队列列表）
- [ ] catRosterModal（🐾 Katzen-Haus）
- [ ] auditModal（📜 Lern-Verlauf 最近 150 条）
- [ ] gameModal（小游戏 + 语法钻练通用弹层：标题/进度/🔥combo/✖️/进度条/答题区）
- [ ] infoModal（ℹ️ 各页信息指南）
- [ ] standQuickMenu（⚙️ 快捷下拉：点外面应关闭）
- [ ] secretCheatDrawer（🐾 Geheimtür 抽屉：再点应收起）
- [ ] 搜索浮层×3（历史下拉 / 范围条 / 临时横幅）
- [ ] 筛选坞×3（dict / practice / game：FAB 展开 + ✖️ 收起）
- [ ] gardenQuickBubble（喂食/浇水气泡：点外面收起）
- [ ] 效果层（lesenDim 遮罩 / lesenFlash 闪光 / lesenFx 画布 / confettiLayer 彩带：不残留、不挡点击）

### 1.3 交互与输入

- [ ] 点按 / 长按 / 左滑右滑（卡片印章、删除区）/ 拖动（花园平移、卡包右拖）/ 下拉刷新（应无）/ 双击缩放（**应禁用**）/ 捏合（**应禁用**）
- [ ] 键盘：搜索输入（德文变音、中文、emoji）、🎤 录音（MediaRecorder：mp4 优先、30s 上限、权限拒绝时优雅降级）、🗣️ 回放、🔁 对比
- [ ] 输入边界：搜索（超长、非法字符、纯空格、粘贴大文本）、备份导入（粘贴非法 JSON、超长、空）
- [ ] 音频：🔊/💬 播放（音频上下文被 iOS 打断后点按恢复 `interrupted`/`closed`）、自动发音连播、语速 🐇 切换后 `playbackRate` 在 `loadedmetadata` 重应用
- [ ] 画布：花园 canvas 点按命中（植物/猫）、WebGL 卡包 canvas（lesenPack3d / lesenRibbons）渲染不报错
- [ ] 导航：底部 4 tab + 搜索 pill 切换、Stand 页进出、返回后落点正确

### 1.4 状态组合（同一模块在不同状态下各测一轮）

- [ ] 首次打开（空 localStorage）／ 老用户回访（有进度）／ 🗑️ 重置后
- [ ] 5 主题 × 昼夜自动（Auto 跟随系统）
- [ ] 左右手切换（🔊/💬 与搜索 pill 镜像布局）
- [ ] 释义语言 中 / EN / Beide（Vokabelheft 提示跟随）
- [ ] 音效 AN / AUS
- [ ] 密度 / 基础字号 / 字体 / 词·冠词·句·提示字号各档
- [ ] 空牌组（⭐/🔁 筛选 0 词）／ 满牌组
- [ ] 包模式 🎁 开 / 关；排除已掌握 🙈 开 / 关；听力模式 🎧 开 / 关
- [ ] 花园：0 猫 / 5 猫 / 10 猫（滑块上限）、季节轮转、天气切换、有/无脏东西、全屏进/出
- [ ] 每日状态：任务未完成/完成、游戏奖励已领/未领（+1❤️ 上限生效）、streak 0/连续

## 2. 测试方法（两层）

### Tier 1：确定性扫测脚本 `tests/sweep.js`（待建）

- 纯 Node（22+ 内置 WebSocket）+ CDP（Chrome DevTools Protocol），**零依赖**
- 每次启动**全新**无头 Edge（`--user-data-dir` 临时目录跑完即删，不污染状态）：
  `"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless=new --disable-gpu --remote-debugging-port=9222 --window-size=390,844 --autoplay-policy=no-user-gesture-required --use-fake-ui-for-media-stream --use-fake-device-for-media-stream http://localhost:8000/index.html`
  （fake media stream 供 🎤 录音测试；autoplay 策略供音频测试）
- 流程：加载页面 → `Emulation.setDeviceMetricsOverride`（390×844 移动视口）→ DOM 枚举所有可点元素（button/input/select/[onclick]/[role=button]/cursor:pointer/.chip/.seg-btn 等）→ 逐个发**真实事件**（`Input.dispatchMouseEvent` 按下→抬起；滑动用 `Input.dispatchTouchEvent` touchStart/Move/End，不是合成 `.click()`）→ 每步记录：console 报错（`Runtime.exceptionThrown`）、DOM 变化、弹层开/关、截图（`Page.captureScreenshot`）
- 输入框：`Input.insertText` / `Input.dispatchKeyEvent` 输入测试文本，检查是否被接受
- 弹层：打开后依次测三条关闭路径（✖️ / 遮罩 / 动作按钮）
- 输出：`tests/reports/sweep_<date>.json`（机器读）+ `.md`（人读）+ 截图目录 `screenshots/sweep_<date>/`（gitignored，留 3 天）
- 不变量断言：零未捕获 JS 错误 ／ 弹层都能关 ／ 点完页面不白屏 ／ 导航后落在预期页 ／ 效果层不残留

### Tier 2：AI 分诊 + 行为断言

- 读扫测报告 + 看被标记的截图 → 判断：真 bug ／ 预期行为（如禁用按钮、隐藏按钮）／ 误报
- 可疑点 → 固化成 `#xxx tap` 行为钩子（点击 → 断言状态变化 → 恢复现场）。候选钩子：
  - `#revealBtn tap` → `#cardAnswer` 可见
  - `#markKnownBtn tap` → 卡片前进 + SRS 状态更新
  - `#cardStarBtn tap` → ⭐ 切换 + STAR 牌组计数变化
  - 主题 swatch tap → `<html>` data-theme 属性变化 + localStorage 持久化
  - `#secretDoorToggle tap` → 抽屉显隐
  - `#searchInput` 输入 → 结果列表刷新 + 历史写入
  - `#exportProgressBtn tap` → 剪贴板有 JSON
- 行为钩子抓「结果不对」，扫测脚本抓「坏掉」，两者互补

## 3. 执行模式

### 手动触发（用户发口令）

1. 读本文件 → 看 §5 进度表，挑未测/待复测的模块（或用户指定的模块）
2. 执行（有 sweep.js 就用，没有就 AI-driven 手动测：起 `python -m http.server 8000` → 无头 Edge 截图 + CDP 点按）
3. 更新 §5 进度表 + 输出本轮报告（发现什么、修了什么、固化了什么钩子）
4. 真 bug 按 §4 闭环

### 定时执行（用户想要时再设，不要自作主张设）

- 用 automation cron（如 `0 3 * * *` 凌晨 3 点）：shell 跑 `node tests/sweep.js` → prompt 让 AI 会话读报告分诊 → **只在发现真问题时通知用户**
- 注意：定时任务在新会话跑，prompt 必须写明「读 D:\d_other\mein-woerterbuch-lab\TEST_PLAN.md 并按其执行」

## 4. Bug 处理流程

1. 发现 → 分诊（真 bug ／ 预期 ／ 误报）
2. 真 bug → 修复 → `node --check` 语法检查 → **真实点击验证**（不是命中测试！）→ 无头 Edge 390×844 截图目视 → commit + push（`lab` 远程 / `bionic/preview` 分支）
3. 固化成行为钩子 `#xxx tap`，登记到本文件 §2 Tier 2 钩子清单
4. 在 §5 进度表标记「已验证 + 日期」
5. 里程碑时更新 `PROJECT_HANDOFF.md` + `CHANGELOG.md` §C

## 5. 进度追踪（每轮执行后更新此表）

| 模块 | 最近扫测 | 状态 | 备注 |
|---|---|---|---|
| 顶栏 + Podcast 条 | — | ⬜ 未测 | |
| 词典页 + 搜索 | 2026-12-18 | ✅ Phase 1 已扫 | 搜「haus」→结果/✖️清空/scope 行通过；6 层搜索/历史/键盘顶起待 Phase 2 |
| Laut Lesen（卡包 + 学习卡） | — | ⬜ 未测 | 3D WebGL/滑动/录音/工具坞 |
| Spiele & Grammatik | — | ⬜ 未测 | 5 游戏 + 6 钻练 + 任务成就 |
| 花园 | — | ⬜ 未测 | canvas 点按/平移/全屏/资源 |
| Stand 页 + 设置 | 2026-12-18 | ✅ Phase 1 已扫 | 快捷菜单/5 设置段/作弊门/备份-重置通过；热力图/Feintuning/色码待 Phase 2 |
| 弹层×5（podcast/catRoster/audit/game/info） | 2026-12-18 | ✅ Phase 1 已扫 | 打开/✖️/背景点击全过（gameModal 按设计只 ✖️） |
| 浮层×6（quickMenu/cheatDrawer/搜索浮层/筛选坞×3/bubble） | — | ⬜ 未测 | |
| 交互/输入 | — | ⬜ 未测 | 滑动/录音/音频/画布 |
| 状态组合 | — | ⬜ 未测 | 主题/手/语言/空满牌组/首次回访 |

## 6. 已知局限（诚实声明）

- **无头浏览器 ≠ 真 iPhone**：iOS Safari 特有问题（底部工具栏隐藏、滚动回弹、WKWebView 差异、音频会话 `playback` 类型、`visualViewport` 键盘顶起）模拟不了；JS 层 bug 约能抓 90%，剩余靠用户真机反馈。
- **WebGL 差异**：卡包 3D（lesenPack3d）与花园 canvas 在无头 + SwiftShader 下渲染可能与真机不同；`smoothstep` 需 `edge0 < edge1`（Win11 ANGLE 护栏）——扫测只能验证「不报错」，不能验证「好看」。
- **录音**：headless 用 fake media stream，测的是「流程不崩」，不是「真麦克风录音质量」。
- **扫测抓「坏」，钩子抓「错」**：点了没反应/崩溃/报错能抓到；「点了但结果不对」需要行为断言覆盖（逐个固化）。
- **触摸事件**：应用大量用 pointer/touch 事件做滑动，CDP 鼠标事件可能不触发——sweep.js 必须用 `dispatchTouchEvent`，否则滑动类交互会漏测。
- 系统权限弹窗、真实支付等超出范围。

## 7. 首轮（Phase 1）建议范围

1. 建 `tests/sweep.js`（若还没建）+ 起本地服务
2. 首轮扫：**Stand 页 + 全部 5 个弹层 + 搜索流程**（设置持久化、备份/重置、弹层关闭路径是高风险区）
3. 输出第一份报告 → AI 分诊 → 真 bug 修复闭环
4. 后续每轮挑 1–2 个模块（建议顺序：Laut Lesen → 花园 → Spiele → 词典），渐进收敛到 §1 全覆盖