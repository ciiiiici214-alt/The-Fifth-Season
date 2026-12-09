# The Fifth Season

HTML、CSS、JavaScript 分开保存，使用用户提供的 Palmetto 字体和背景图。

## 本地打开

在 VS Code 终端运行 `node server.mjs`，浏览器打开 http://127.0.0.1:5173/ 。核心游戏也可双击 index.html 打开，摄像头建议在 localhost 或 HTTPS 下使用。

## 开头与菜单

开启摄像头后，握拳再张开手掌可从圆环进入菜单，也可在菜单、序章、教学与目标提示页继续。菜单可以先伸出食指悬停选项，再握拳张开确认。未选中项目时确认会开始新游戏。鼠标仍可按住圆环顺时针转一圈。

`New game` 开始序章；`continue` 恢复同一浏览器的本地存档；`exist game` 返回圆环并关闭摄像头。没有存档时 continue 不可用。鼠标可以直接点击，入口按 Enter 可进入菜单。

## 关卡

左右方向键 / A D 行走，上方向键 / W / 空格跳跃。张开手掌并向左右倾斜控制行走，扶正手掌停止，单独向上伸食指跳跃。摄像头画面可以在任意位置识别这些动作，并用箭头反馈。风雪序章和手势教学页都可用握拳后张开手掌继续。冬季收齐十枚树叶后走到右端进入春季。Escape 返回菜单。

## 性能与素材

手势检测首选独立 Worker，256×192 输入，避免同步识别阻塞动画；不支持的浏览器使用低频 GPU 备用路径。识别不阻塞基础游戏加载。视频只在本机处理，模型随站点提供，开启摄像头时才加载；localhost / HTTPS 不依赖第三方 CDN。直接打开 file:// 时的兼容路径仍可能需要联网。

高 DPI 画布限制像素总量，菜单与森林预缩放缓存，仅绘制视野内树叶；减少雪粒和 DOM 更新。圆环与光标在动画帧内插值，角色与猫使用用户模型图清理出的透明精灵。加载细线宽度为桌面 48%、最大 640px，进度平滑变化。

角色素材与清理提示词见 [image/game/prompts.md](image/game/prompts.md)。画面反馈参考 [Neva 官方介绍](https://neva.game/) 的克制 UI 与旅途氛围，未复制其游戏素材。

入口是 `index.html`。`css/` 存放界面样式和字体。`js/game.js` 管理主流程，`js/level.js`、`js/spring.js` 分别存放冬季和春季关卡，`js/spring-foliage.js` 管理春季浮叶，`js/interaction.js` 和 `js/hand-tracker.js` 负责手势。`image/game/` 存放处理后的游戏画面，`audio/` 存放脚步声片段，`vendor/mediapipe/` 存放手势识别组件，`image/` 可存放设计原图，`tests/` 存放验证脚本。

`css/font.css` 内嵌原始 PALMETTOV0.4TEST-REGULAR.OTF，支持直接打开 HTML。`node build.mjs` 重新生成字体 CSS 并复制完整静态游戏到 `dist/`。

## 验证与部署

- `node tests/check-interaction.mjs`：圆环平滑、逆向与跳点、单手捏合和去重。
- `node tests/check-level.mjs`：十枚树叶、连续雪岸、跳跃与终点。
- `node build.mjs`：静态资源构建。

GitHub 为 origin 指向的仓库。Cloudflare 按用户最新要求暂缓。本机发布命令为 `npx wrangler deploy`，需要先完成官方登录。

本地 Worker 实际推理冒烟检查：打开 /tests/hand-tracker.html，使用空画布验证同站模型初始化及 ImageBitmap 帧传输，不需要摄像头。


风雪序章页新增握拳到张开手掌的翻页手势：先稳定握拳约 0.2 秒，再在 2.5 秒内张开并保持约 0.2 秒。只张手不会翻页；失去跟踪或切换页面会清除准备状态。测试：node tests/check-story-gesture.mjs。
本地画面同时保留灰白角色、纯白树叶、连续步态、菜单悬停延时与山后日出调整。

## Spring 章节

冬季收齐十枚树叶并到达右端后自动进入 Chapter 2。Spring1 背景出现满 5 秒后显示章节原文，再过 5 秒进入春季路线。路线把 Spring2 至 Spring5 和苔台跳跃场景接在同一张地图上，镜头连续跟随，可往返补收叶子。落水回到所在路段的起点。

春季画面在接缝处重叠渐变，相邻路段使用统一的色调。风吹效果取自背景原画中的藤叶、树冠局部和铃兰。启用系统的减少动态效果设置后，植物保持静止。春季右上角累计显示八片叶子的收集进度，继续游戏时从存档所在路段的起点出发。

正常游玩从 http://127.0.0.1:5173/ 进入。只看春季可以打开 http://127.0.0.1:5173/?chapter=spring 。春季直达预览不覆盖存档。验证命令为 `node tests/check-spring.mjs` 和 `node tests/check-season-flow.mjs`。

素材位于 image/game/spring：spring1 直接使用 image/Spring1.png；spring2–spring6 使用内置 imagegen 从对应参考图清理已有旅人、猫、文字和道具以避免重影，提示词记录在 image/game/spring/prompts.md。
