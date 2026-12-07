# The Fifth Season

HTML、CSS、JavaScript 分开保存，使用用户提供的 Palmetto 字体和背景图。

## 本地打开

在 VS Code 终端运行 `node server.mjs`，浏览器打开 http://127.0.0.1:5173/ 。核心游戏也可双击 index.html 打开，摄像头建议在 localhost 或 HTTPS 下使用。

## 开头与菜单

食指或鼠标按住圆环顺时针转一圈，进入主菜单。食指悬停使选项放大发光，单手拇指与食指捏合约 150ms 确认，松开后才能再次确认。捏合时暂时锁定已有选项以容许手指移动。

`New game` 开始序章；`continue` 恢复同一浏览器的本地存档；`exist game` 返回圆环并关闭摄像头。没有存档时 continue 不可用。鼠标可以直接点击，入口按 Enter 可进入菜单。

## 关卡

左右方向键 / A D 行走，上方向键 / W / 空格跳跃。张开手掌左右移动控制行走，回到中心停止，单独向上伸食指跳跃。共十枚纯白色树叶，带柔和白色光晕，收集时有白色粒子反馈，右上角十格对应各枚树叶。高处树叶需要跳跃，连续雪岸可向左返回补收。收齐十枚后走到右端进入结尾。Escape 返回菜单。

## 性能与素材

手势检测首选独立 Worker，256×192 输入，避免同步识别阻塞动画；不支持的浏览器使用低频 GPU 备用路径。识别不阻塞基础游戏加载。视频只在本机处理，模型随站点提供，开启摄像头时才加载；localhost / HTTPS 不依赖第三方 CDN。直接打开 file:// 时的兼容路径仍可能需要联网。

高 DPI 画布限制像素总量，菜单与森林预缩放缓存，仅绘制视野内树叶；减少雪粒和 DOM 更新。圆环与光标在动画帧内插值，角色与猫使用用户模型图清理出的透明精灵。加载细线宽度为桌面 48%、最大 640px，进度平滑变化。

角色素材与清理提示词见 [assets/prompts.md](assets/prompts.md)。画面反馈参考 [Neva 官方介绍](https://neva.game/) 的克制 UI 与旅途氛围，未复制其游戏素材。

入口是 `index.html`。`css/` 存放界面样式和字体。`js/game.js` 管理主流程，`js/level.js`、`js/spring.js` 分别存放冬季和春季关卡，`js/spring-foliage.js` 管理春季浮叶，`js/interaction.js` 和 `js/hand-tracker.js` 负责手势。`assets/` 是游戏使用的素材，`image/` 可存放设计原图，`tests/` 存放验证脚本。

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

冬季收齐十枚树叶并到达右端后自动进入 Chapter 2。Spring1 背景出现满 5 秒后显示用户提供的章节原文，再过 5 秒进入 Spring2。后续依次为 Spring2、Spring3、Spring4、Spring5、苔台跳跃场景；保持左右行走、空格或食指跳跃，走到右端自动接下一场景，落水回到当前场景起点。Spring4 的原有标题在背景显示 5 秒后淡入。

浮叶独立随风漂移、翻转，背景图片里的树枝和地面保持固定。启用系统的减少动态效果设置后，浮叶动画会关闭。春季右上角显示五个场景累计收集的叶子数量，存档会保留已拾取的叶子，继续时从当前场景起点出发。

正常游玩从 http://127.0.0.1:5173/ 进入。只看春季可以打开 http://127.0.0.1:5173/?chapter=spring 。春季直达预览不覆盖存档。验证命令为 `node tests/check-spring.mjs` 和 `node tests/check-season-flow.mjs`。

素材位于 assets/spring：spring1 直接使用 image/Spring1.png；spring2–spring6 使用内置 imagegen 从对应参考图清理已有旅人、猫、文字和道具以避免重影，提示词记录在 assets/spring/prompts.md。
