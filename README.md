# Electron Demo / Electron 演示

一个无边框的单窗口演示。界面用 Vue，窗口和系统能力用 Electron。Windows、macOS、Linux 使用同一套自绘标题栏。

A single frameless window. Vue draws the interface. Electron owns the window and the operating-system capabilities. Windows, macOS, and Linux share the same custom title bar.

## 做什么 / What it does

**中文** 窗口默认 500×500 逻辑像素，居中，最小 320×200。标题栏空白处拖动整扇窗口，边缘由系统改变大小。左上角是「菜单」和「时钟」，右上角是最小化、最大化或还原、关闭。

**English** The window opens at 500×500 logical pixels, centered, with a minimum of 320×200. The empty title bar drags the whole window. The system resizes it from the edges. Menu and Clock are at the top left. Minimize, maximize or restore, and close are at the top right.

**中文** 菜单里有夜间和日间主题、毛玻璃开关，以及毛玻璃透明度滑杆。毛玻璃打开时，整扇窗口是同一层材质：Windows 用亚克力，macOS 用系统模糊，其余环境用 CSS 背景模糊。关掉毛玻璃后，整扇窗口变成对应主题的实色。

**English** The menu holds the night and day theme, the frosted-glass switch, and a slider for the glass transparency. With glass on, the whole window uses one material: acrylic on Windows, system vibrancy on macOS, and a CSS backdrop blur elsewhere. With glass off, the whole window becomes the solid color of the active theme.

**中文** 「菜单」旁边是「时钟」。开关默认关闭。打开后，窗口里显示本地时间的翻页钟，精确到秒。只有变化的那一位会翻：上半张旧数字落下，下半张新数字落定。时钟显示时，下面再出现一个开关，把面板在矩形和圆形之间切换，默认矩形。整块面板都可以拖动，拖动不会移动窗口。面板不能拖出窗口；改形状时如果会超出，会收回窗口内。位置只在本次运行中保留。时钟跟随全局的日间、夜间和毛玻璃，面板自己只有形状和底。

**English** Beside Menu is Clock. Its switch is off by default. When on, the window shows a flip clock of the local time, down to the second. Only a digit that changes flips: the old upper half falls, and the new lower half settles. While the clock is visible, a second switch appears below and toggles the panel between a rectangle and a circle. The rectangle is the default. The whole panel can be dragged, and dragging it does not move the window. The panel stays inside the window, and changing its shape pulls it back in if the new shape would stick out. The position lasts only for the current run. The clock follows the global day, night, and glass settings. The panel supplies only its shape and its own background.

**中文** 在标题栏下面的空白处点击，会有一滴水落到该点，并荡开一圈涟漪。菜单、滑杆、标题栏按钮和时钟面板不触发水滴。

**English** A click on the empty area below the title bar drops one bead of water on that point and draws one ripple. The menus, the slider, the title-bar buttons, and the clock panel do not spawn a drop.

**中文** 「菜单」和「时钟」同时只能打开一个。再次点击对应按钮、按 Esc、点击菜单以外、开始拖动或缩放、窗口失焦、最小化、最大化或还原时，菜单关闭。开关和滑杆操作时菜单保持打开。

**English** Menu and Clock cannot be open at the same time. A menu closes on a second click of its button, Escape, a click outside the menu, the start of a move or resize, window blur, minimize, and maximize or restore. It stays open while a switch or the slider is used.

## 怎么运行 / How to run

**中文** 本仓库依赖本机命令行里的 `electron`。Vue 和 Vite 安装在项目里。

**English** This repository expects the `electron` command on the machine. Vue and Vite are installed in the project.

```bash
npm install
npm run dev
```

**中文** `npm run dev` 先在 `http://127.0.0.1:5173/` 启动 Vite，再打开 Electron 窗口。关掉窗口后，开发进程一并退出。

**English** `npm run dev` starts Vite at `http://127.0.0.1:5173/` and then opens the Electron window. Closing the window stops the development processes.

## 代码放在哪里 / Where the code lives

**中文** 根目录只放工具链入口。主进程在 `electron/`：启动、窗口、外观策略和 IPC 分开。渲染进程在 `src/`：`app/` 拼装窗口壳，`ui/` 放界面，`features/` 放状态和策略，`styles/` 放共用样式。

**English** The repository root keeps toolchain entry points only. The main process is under `electron/`: startup, the window, appearance policy, and IPC are separate. The renderer is under `src/`: `app/` composes the shell, `ui/` holds the interface, `features/` holds state and policy, and `styles/` holds shared styles.

**中文** 改代码前先读 `AGENTS.md`。那一份是中英对照的编码规范，人和 Agent 都要遵守。

**English** Read `AGENTS.md` before changing code. It is the bilingual coding standard for people and agents.
