# Homeward for Codex

A lunar theme for Codex on Windows with orbital lights, text ripples, and a local theme control panel.

[Download the theme](https://github.com/castlale/homeward-codex-theme/archive/refs/heads/main.zip)

<details>
<summary>简体中文</summary>

# 归航 · Codex 桌面主题

**5.3.0**　[下载完整项目](https://github.com/castlale/homeward-codex-theme/archive/refs/heads/main.zip) · [安装与切换](#安装与切换) · [Windows 启动器](#windows-启动器) · [仅下载主题包](#仅下载主题包)

白天用暖白和钴蓝的「地月通信」，夜晚切到石墨灰和深蓝的「夜航」。两版共用一套排版和动效设置。宽屏时，两颗金色光点沿阅读区两侧的地月轨道移动。缩小窗口，轨道自动收起，给正文和输入框留出空间。

## 夜航 · 深色

![夜航宽屏会话，石墨灰阅读区、蓝色表头和金色轨道信标](docs/night.png)

配色取自 [PlayStation《识质存在》游戏截图](https://www.playstation.com/en-sg/games/pragmata/)。舱室的石墨灰 `#16191B` 用作背景，月面灰白 `#C3CDCB` 用于正文。外套的两种蓝色分别用于操作栏和选中项，反射光蓝 `#61B8EE` 标记交互，舷窗金 `#D8A936` 点亮轨道和发送键。

## 地月通信 · 浅色

![地月通信宽屏会话，同一段示例报告在暖白底色下的排版](docs/conversation.png)

暖白阅读区搭配深蓝操作栏。标题下划线、引用条和发送键沿用金色点缀，方便在两种外观间找到相同的操作位置。

### 窄窗口对照

| 夜航 | 地月通信 |
| :---: | :---: |
| ![深色观星计划对话](docs/night-compact.png) | ![浅色观星计划对话](docs/conversation-compact.png) |

以上预览由仓库内的主题样式和离线示例生成，使用虚构内容。实际布局随 Codex 版本、系统字体和缩放变化。

下载并解压完整项目后，在浏览器打开 [docs/compare.html](docs/compare.html) 可拖动滑块对比两版。打开 [docs/night-study.html](docs/night-study.html) 可查看取色位置、初版与定稿的差异及文字对比度。游戏截图从 PlayStation 图库联网加载，色值和对话示例可离线查看。

## 安装与切换

在 Windows 桌面端和 Node.js 24 上验证。使用完整项目可获得轨道动效、首页字符水波和控制面板，无需安装 npm 依赖。

1. [下载项目 ZIP](https://github.com/castlale/homeward-codex-theme/archive/refs/heads/main.zip) 并解压，或克隆仓库。打开含有 `package.json` 的文件夹，在这里启动终端。
2. 首次启用前请保存工作并正常退出 Codex。若已有其他 Theme Studio 管理器运行，请先用原管理器恢复原生外观并停止服务，避免连接到旧版。
3. 选择下表中的一条启动命令。建议将 Codex 原生外观也设为对应的深色或浅色，让编辑器和终端与主题一致。

| 操作 | 命令 |
| --- | --- |
| Windows 按上次选择启动 | `npm run launch` |
| 启用夜航 | `npm run night` |
| 启用地月通信 | `npm start` |
| 打开主题库 | `npm run panel` |
| 检查管理器状态 | `node studio/scripts/theme.mjs status` |
| 切回原生外观，保留管理器 | `node studio/scripts/theme.mjs native` |
| 恢复原生外观并停止管理器 | `npm run restore` |

管理器运行时，可以从应用内的 **◐** 菜单切换版本，无需重启。两版共用光标、文字渐显、首页人物、水波和额度显示偏好。滚动时轨道光点暂停，停止滚动约 240 毫秒后继续。窗口失焦、切到后台或系统要求减少动态效果时，动效也会暂停。

## Windows 启动器

在 Windows x64 上，`npm run launch` 会读取 `%LOCALAPPDATA%\CodexThemeStudio\guihang-edition.txt`。首次使用默认打开「地月通信」。选过「夜航」后，下一次从归航入口启动就会沿用夜航。`npm start` 和 `npm run night` 仍可直接指定版本。

**固定到任务栏**

1. 将解压后的项目放到长期保留的目录。启动器使用项目自带的 `studio/`，无需另外安装技能。适用于安装了 `OpenAI.Codex` 应用包且主程序为 `ChatGPT.exe` 的 Windows 电脑。
2. 使用安装在 `%ProgramFiles%\nodejs` 的 64 位 Node.js 和 .NET Framework 4.x，运行 `npm run build:launcher`。构建会验证本机 OpenAI 程序签名并读取图标，在 `windows/` 下生成 `ChatGPT · 归航.exe`。
3. 在资源管理器中右键该文件，选择「显示更多选项 → 固定到任务栏」。也可为它创建桌面快捷方式。请将程序和脚本保留在原目录。
4. 从新入口启动并确认主题生效后，可取消固定旧图标。开始菜单中的官方入口仍然可用，从那里直接启动不会自动加载归航。

**遇到启动问题**　若普通窗口已经打开且没有启用主题端口，启动器可以等待你从托盘正常退出，然后再打开客户端。它不会强制结束会话。启动时会检查本机端口归属，等待主窗口稳定，并在加载后核验主题。临时加载失败最多重试两次。

运行 `npm run launch -- --check` 可检查程序签名、进程和端口，不会打开客户端。结果记录在 `%LOCALAPPDATA%\CodexThemeStudio\launch-guihang.log`。`ready` 表示通过预检，`active` 表示主题已经通过窗口验证。

如果提示端口占用，请先检查旧实例。恢复原生外观后，如需关闭本次启动的本地调试端口，请正常退出 Codex，再从官方入口启动。项目不会替换 Codex 安装目录中的文件。客户端升级后，部分样式可能需要适配。

## 仅下载主题包

如果已有兼容的 Theme Studio，可以直接导入 `.codex-theme` 文件。包内含主题清单、样式和美术资源。其他版本的运行时可能缺少滚动暂停、水波和归航控制面板等功能。

| 外观 | 下载 5.3.0 | 主题 ID |
| --- | --- | --- |
| 深色 | [归航 · 夜航](https://raw.githubusercontent.com/castlale/homeward-codex-theme/main/packages/Guihang-Night-5.3.0.codex-theme) | `diana-night` |
| 浅色 | [归航 · 地月通信](https://raw.githubusercontent.com/castlale/homeward-codex-theme/main/packages/Diana-Communication-5.3.0.codex-theme) | `diana-porcelain` |

## 构建与验证

[基础样式](src/base.css) 和 [地月轨道](src/orbits.mjs) 由两版共用。[夜航构建脚本](src/night.mjs) 负责配色映射，再叠加 [深色界面样式](src/night.css)。生成文件位于 `studio/themes/`。

```sh
npm run build
npm test
npm run packtheme
```

构建会对两版执行预检。测试会比较构建结果与 `packages/` 中的发布包，并运行核心、额度和平台检查。[启动器测试](test/launcher.mjs) 模拟 10 种场景，包括首次启动、加载重试、端口冲突与用户取消等待。真实开机后的首次启动仍需单独验证。导出文件保存在 `dist/`，比对时忽略导出时间。

如需测试界面或重新生成本页预览，请先安装 Chrome，再运行以下命令。

```sh
npm install --no-save --package-lock=false playwright@1.62.1
npm run test:ui
npm run preview
```

界面测试分别检查两版在 11 种尺寸下的轨道位置、窄屏隐藏和横向溢出，测试截图保存在 `qa/`。`npm run preview` 会重建 `docs/` 中的四张预览图。


## 本机数据与来源

Theme Studio 在本机使用回环调试连接和控制服务。只在可信设备上运行，请勿转发端口或分享本地管理器的状态文件与访问令牌。Windows 默认状态目录为 `%LOCALAPPDATA%\CodexThemeStudio`。额度显示默认关闭，启用后读取本机客户端提供的额度状态。

`studio/` 包含基于 Codex Theme Studio 修改的运行时与控制面板，保留了 [上游 MIT 许可及版权声明](studio/LICENSE)。本项目为非官方主题，首页人物图为主题创作素材。仓库不包含商业字体文件，未安装对应手写字体时使用系统回退字体。

</details>
