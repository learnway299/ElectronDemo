# 编码规范 / Coding Standard

本文件是这个仓库的编码规范。人和 Agent 在修改代码之前都要读它，并按它放置代码、划分边界、做审查。

This file is the coding standard for this repository. People and agents read it before changing code, and use it for placement, boundaries, and review.

产品行为以当次需求为准。本文件约束结构和质量，不代替需求说明。

Product behavior follows the current request. This file governs structure and quality. It does not replace a product specification.

## 1. 架构 / Architecture

### 1.1 进程分开 / Keep the processes apart

**中文** 主进程负责操作系统：窗口、会话、原生外观、系统事件。渲染进程负责界面。两边只通过预加载脚本里声明的接口通信。

**English** The main process owns the operating system: windows, session, native appearance, and system events. The renderer owns the interface. The two sides talk only through the API declared in the preload script.

### 1.2 渲染进程用 MVVM / Use MVVM in the renderer

**中文** 界面是 View，响应式状态和用户操作是 ViewModel，不接触界面的计算是 Model。Vue 已经提供这层绑定。不要再平行做一套 MVC 或 MVP。

**English** The interface is the View. Reactive state and user actions are the ViewModel. Computation that does not touch the interface is the Model. Vue already provides that binding. Do not add a parallel MVC or MVP layer.

### 1.3 依赖只朝一个方向 / Dependencies point one way

**中文** 界面组件可以调用功能模块。功能模块不引用页面组件，也不操作窗口对象。主进程不包含标记或样式。

**English** UI components may call feature modules. Feature modules do not import page components and do not touch window objects. The main process contains no markup or styles.

## 2. 目录 / Layout

仓库根目录只放工具链入口：`package.json`、锁文件、`index.html`、Vite 配置，以及本文件。业务源码不放在根目录。

The repository root holds toolchain entry points only: `package.json`, the lockfile, `index.html`, the Vite config, and this file. Application source does not live at the root.

```text
electron/
  main.cjs            启动 / bootstrap
  preload.cjs         唯一桥 / the only bridge
  window/             窗口创建与系统事件 / window creation and system events
  services/           主进程策略，例如外观 / main-process policy, such as appearance
  ipc/                频道注册与参数检查 / channel registration and payload checks
src/
  main.js             渲染进程入口 / renderer entry
  app/                窗口壳，只负责拼装 / window shell, composition only
  ui/                 可复用界面 / reusable interface
  features/           状态、策略、无界面计算 / state, policy, and headless computation
  styles/             跨组件样式 / styles shared across components
scripts/              开发脚本 / development scripts
```

### 2.1 新代码进对应目录 / New code goes in its directory

**中文** 新文件按上面的职责创建。一次改动碰到仍放在旧位置的文件时，把该文件一起移到对应目录。不要顺手搬动这次没改到的文件。

**English** Create new files under the directory for their role. When a change touches a file that still sits in an old location, move that file in the same change. Do not relocate files the change does not touch.

### 2.2 按功能就近放置 / Colocate by feature

**中文** 一个功能的状态、操作和只服务于它的样式放在同一功能目录。多个界面共用的样式才放进 `src/styles/`。

**English** A feature's state, actions, and styles that serve only that feature stay in that feature directory. Styles shared by several screens go in `src/styles/`.

## 3. 模块边界 / Module boundaries

### 3.1 界面不写策略 / The interface does not own policy

**中文** 组件负责展示和把操作交出去：点击、输入、开关。是否开关菜单、外观如何作用到窗口、动画如何推进，放在 `src/features/`。

**English** Components display state and forward actions: clicks, input, and toggles. Menu policy, how appearance reaches the window, and how an animation advances belong in `src/features/`.

### 3.2 主进程不写界面 / The main process does not own the interface

**中文** 窗口尺寸、系统材质、焦点和生命周期放在 `electron/`。主进程通过明确的调用改变窗口，不解析页面结构。

**English** Window size, system materials, focus, and lifetime belong in `electron/`. The main process changes the window through explicit calls. It does not interpret page structure.

### 3.3 预加载脚本保持很薄 / Keep the preload thin

**中文** `preload` 只做白名单转发：调用、订阅、取消订阅。不写业务判断，不把 `ipcRenderer` 整个交到页面。

**English** The preload script only forwards a whitelist: calls, subscriptions, and unsubscription. It contains no business decisions and does not hand the whole `ipcRenderer` to the page.

## 4. 进程边界 / Process boundary

### 4.1 频道稳定且可检查 / Channels are stable and checked

**中文** 每个 IPC 频道名称固定，参数在主进程检查类型和范围。能结构化克隆的数据才能过界。函数、DOM 节点和类实例不过界。

**English** Each IPC channel has a fixed name. The main process checks the type and range of its arguments. Only structured-cloneable data crosses the boundary. Functions, DOM nodes, and class instances do not.

### 4.2 页面没有 Node 能力 / The page has no Node capability

**中文** 保持上下文隔离和沙箱。不打开 `nodeIntegration`，不使用远程模块。页面需要的能力逐个加到预加载接口里。

**English** Keep context isolation and the sandbox. Do not enable `nodeIntegration` and do not use the remote module. Add each capability the page needs to the preload API on its own.

### 4.3 不信任渲染进程 / Do not trust the renderer

**中文** 主进程把渲染进程的消息当成外部输入。拒绝未声明的窗口打开。渲染进程崩溃或无响应由主进程接收，不让页面异常直接拖垮主进程。

**English** The main process treats renderer messages as external input. Deny undeclared window opens. The main process receives renderer crashes and unresponsiveness so a page failure does not take the main process down with it.

## 5. 生命周期 / Lifetime

这些条目对应原生程序里的释放、悬空引用和对象树归属。JavaScript 没有手动 `free`，监听和窗口引用同样要有归属。

These items correspond to release, dangling references, and object ownership in native programs. JavaScript has no manual `free`. Listeners and window references still need an owner.

### 5.1 谁注册谁释放 / The owner releases what it registers

**中文** IPC 订阅、窗口事件、`ResizeObserver`、定时器和动画帧，在窗口关闭或组件卸载时解除。解除函数和注册放在一起。

**English** Remove IPC subscriptions, window events, resize observers, timers, and animation frames when the window closes or the component unmounts. Keep the unsubscribe path next to the registration.

### 5.2 使用前确认窗口还在 / Check the window before use

**中文** 调用 `BrowserWindow` 或 `webContents` 之前确认对象没有销毁。窗口关闭后清除指向它的模块级引用。

**English** Before calling a `BrowserWindow` or `webContents`, confirm the object is not destroyed. When the window closes, clear module-level references to it.

### 5.3 全局监听跟着窗口走 / Global listeners follow the window

**中文** 主进程上的屏幕、应用级监听在对应窗口关闭时移除。不要把只服务一个窗口的监听留到进程结束。

**English** Remove screen and app-level listeners in the main process when the window they serve closes. Do not leave a one-window listener until the process exits.

## 6. 性能 / Performance

这些条目对应原生程序里的主线程预算、重绘频率和热路径开销。

These items correspond to the main-thread budget, repaint frequency, and hot-path cost in native programs.

### 6.1 主进程不能被堵住 / Do not block the main process

**中文** 主进程里不做长循环、同步重活或自行休眠等待鼠标。主进程一停，所有窗口都停。

**English** Do not run long loops, heavy synchronous work, or a private sleep-wait on the mouse in the main process. When the main process stalls, every window stalls.

### 6.2 高频事件要合并 / Coalesce high-frequency events

**中文** `move`、`resize` 这类在拖动中连续出现的事件，只在状态变化时过 IPC。不要为每一像素发一次消息。

**English** Events that repeat during a drag, such as `move` and `resize`, cross IPC only when the state they care about changes. Do not send one message per pixel.

### 6.3 动画离开响应式系统 / Keep animation off the reactive system

**中文** 逐帧变化的数据放在普通模块里，用一条动画帧循环更新绘制表面。不要把每一帧写入响应式状态。

**English** Keep data that changes every frame in an ordinary module, and update the drawing surface from one animation-frame loop. Do not write every frame into reactive state.

### 6.4 外观修改打在该打的那一层 / Change appearance on the layer that owns it

**中文** 材质、色调和透明度修改负责该效果的那一层。不要用整窗不透明度把文字和控件一起变淡。

**English** Change material, tint, and transparency on the layer that owns that effect. Do not fade text and controls by setting the opacity of the whole window.

## 7. 系统窗口 / System window

### 7.1 使用 Electron 的窗口能力 / Use Electron's window capabilities

**中文** 无边框窗口的移动和缩放走 Electron 提供的拖动区域和可调整大小的系统窗口。不要自写命中测试或私有的移动、缩放循环，除非当次需求明确要求原生窗口过程。

**English** Move and resize a frameless window through Electron's drag regions and the system's resizable window. Do not add a private hit test or a private move and resize loop unless the current request explicitly asks for a native window procedure.

### 7.2 三端同一套交互 / One interaction model on every platform

**中文** Windows、macOS、Linux 使用同一套自绘窗口装饰和同一套操作。只在系统 API 不同的地方分支，例如毛玻璃的实现。

**English** Windows, macOS, and Linux share the same custom chrome and the same actions. Branch only where the system API differs, such as the frosted-glass implementation.

## 8. 修改方式 / How to change the code

### 8.1 一次改动一件事 / One change, one concern

**中文** 一次修改围绕一个目的。不夹带无关整理、无关依赖或无关重写。

**English** A change stays on one purpose. Do not fold in unrelated cleanup, unrelated dependencies, or an unrelated rewrite.

### 8.2 先用平台已有能力 / Prefer the capability already in the platform

**中文** Electron 或 Vue 已经提供的行为，直接使用。新增依赖或原生绑定之前，先确认平台做不到。

**English** Use the behavior Electron or Vue already provides. Before adding a dependency or a native binding, confirm the platform cannot do the job.

### 8.3 沿用现有风格 / Match the surrounding code

**中文** 标识符用英文。用户可见文案沿用界面已经使用的语言。注释只解释代码看不出来的原因。

**English** Identifiers are English. User-visible copy stays in the language the interface already uses. Comments explain only a reason the code itself does not show.

### 8.4 改完要核对受影响的路径 / Check the path you changed

**中文** 界面或交互改动，在运行中的应用里走通那条路径。系统窗口行为在 Electron 窗口里核对，浏览器页只能核对渲染结果。

**English** For an interface or interaction change, exercise that path in the running application. Check system-window behavior in the Electron window. A browser page can confirm the rendered result only.
