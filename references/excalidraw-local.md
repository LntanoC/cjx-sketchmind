# 本地 Excalidraw 执行

已验证官方 `@excalidraw/cli@0.3.0`。需要 Node.js >=22 与现有 Chrome / Chromium / Edge / Firefox。绘图和渲染不需要 Plus、登录或 API Key。

## 安装与自检

安装时在技能目录运行 `./scripts/setup.ps1`。它只在 CLI 缺失或版本过旧时安装指定版本，然后用中文示例完成转换、SVG 和 PNG 渲染。临时验证文件自动清理。不要为了普通绘图自动升级 CLI。

环境已就绪时直接绘图，不在每张图或每次会话前重复安装、完整自检。首次安装或遇到环境错误时使用完整检查：

```powershell
node "<技能绝对路径>/scripts/excalidraw.mjs" doctor --smoke
```

成功结果应包含 `rendering.verified: true`、`chineseLabels: true`、`chineseHandwriting: true` 与原生图元数量。`doctor` 只验证 Node 与 CLI。`doctor --smoke` 还会检查中文 SVG 字体嵌入。

## 新图

以下是 Mermaid 构建路径。多角色业务泳道需保证连续平行的泳道和共同流程方向；自动布局不能满足时，按 [产品图指南](product-diagrams.md) 从原生模板制作新副本并渲染，不强制生成 Mermaid。

1. 把 Mermaid 源文件保存到本次交付目录，如 `01-overview.mmd`。可参考 `templates/architecture.mmd` 的语义颜色；业务结构必须按当前任务重写。
2. 用绝对路径调用脚本，不能假设当前工作目录就是技能目录：

```powershell
node "<技能绝对路径>/scripts/excalidraw.mjs" build "<输出目录>/01-overview.mmd" --out "<输出目录>/01-overview"
```

3. 默认快速模式生成原生图元、设置暖白背景，并从同一场景生成 PNG，省去独立 SVG 渲染。需要两种预览时加 `--preview both`；只需要矢量预览时加 `--preview svg`。脚本检查图元 ID、几何数据、箭头绑定及所选输出格式；这是结构检查加实际渲染验证，不是完整 JSON Schema 验证。
4. 打开本次预览检查中文、文字溢出、节点、连线和留白。SVG 模式检查 SVG，不额外生成 PNG。发现问题后局部修正 `.mmd`，用 `--force` 重新生成。默认保存 `.mmd`、`.excalidraw` 和 `.png`。回复中内联展示 PNG，按用户要求附上可编辑画布的链接。

JSON 中的 `outputs` 是本次交付清单；`timingsMs` 分别记录版本检查、Mermaid 转换、所选预览渲染和总耗时，不包含模型分析及人工/视觉审阅。SVG 单格式输出不返回 PNG 尺寸。切换预览格式不会删除此前导出的其他格式，不能把旧文件当作本轮结果。

支持原生图元的类型包括流程、时序、状态、类图、ER 等。饼图等部分类型会被转换成单张图片，脚本会拒绝把纯图片场景当作原生可编辑图交付；改用原生节点表达或明确提供其他格式。

发布前会检查所有目标文件。同名输出的一次发布失败时，脚本恢复已替换的旧文件，并移除本次新增的文件。另一个同名发布正在进行时，等它结束再重试。若进程被强制终止或文件被其他程序占用导致恢复失败，先确认没有发布进程，再检查输出旁的 `.<文件名>.publishing` 目录；其中的 `previous.*` 是保留的旧文件，核对并恢复后再清理该目录。

Mermaid 自动布局决定图的外框比例，不保证刚好 16:9；优先保证可读性。复杂架构可先用子图分区，必要时拆图。动画按 `templates/animation-template.md` 单独生成 HTML，不声称 `.excalidraw` 自带播放效果。

## 修改已有图

用户已经在 Excalidraw 中编辑过的场景，以 `.excalidraw` 为权威源，保留其坐标、图元 ID、绑定与样式。不要从旧 `.mmd` 重建而覆盖用户的手工修改。

```powershell
node "<技能绝对路径>/scripts/excalidraw.mjs" render "<文件>/现有图.excalidraw" --out "<输出目录>/现有图预览"
```

`render` 只读取原图并生成预览，默认仅 PNG，也支持 `--preview svg|both`。已有场景补导出 SVG 时用 `render --preview svg`，避免重新跑 Mermaid。按任务要求局部编辑 JSON 后，必须重新渲染验证；不要将 SVG 或 PNG 当作可逐节点编辑的原生场景。

## 原生样式与设计配置

新 `build` 默认应用 `scene-style.mjs` 的教学样式，包括手写文字、语义配色、圆角组件、返回线和生命线，并等比展开保留原有几何关系。已有流程图的显式 Mermaid 填色优先保留；角色规则可在设计配置中明确指定。普通 `render` 按传入场景的字体和布局导出。

```powershell
node "<技能目录>/scripts/excalidraw.mjs" build "<图>.mmd" --design "<图>.design.json" --out "<交付目录>/图"
node "<技能目录>/scripts/excalidraw.mjs" decorate "<原图>.excalidraw" --design "<配置>.design.json" --out "<交付目录>/美化副本"
```

`decorate` 保留导入场景的 ID、分组、绑定与箭头方向，统一展开几何与文字并生成新原生画布及预览，不修改输入原图。它不会保留所有原始视觉样式；只在用户要求美化时使用。`--plain` 跳过样式后处理，不能和 `--design` 同用；`render` 拒绝设计参数，防止误把预览操作当成美化。

`.design.json` 是声明式数据，不执行代码。参照 `templates/agent-skill.design.json`：

- `title` / `subtitle`：标题与读图说明；`sequence: true` 用于美化已有时序图。
- `roles`：`match`（文字包含匹配）与 `role`，语义角色为 `neutral/agent/skill/tool/data/result`。
- `phases`：`title/from/to`，按起止消息文字定位阶段背景，并自动编号。
- `cards`：`anchor/title/body/role`，自动在右栏排布；`kind: file` 为直角文档卡片，默认圆角说明卡。
- `cards` 的 `kind: decision`：判断菱形；`retryTo` 指向需重新执行的消息，`successTo` 指向交付消息。每个锚点必须只匹配一个文本元素。
- 默认卡片不画关联线，通过编号和纵向位置对应主图。`connectCards: true` 仅在用户明确需要时启用关联线。
- `decisionLayout` 默认 `compact`：在右侧独立小区域展示通过、修正与局部回流，不跨主图连线；`successLabel/retryLabel` 可自定义分支节点文字。显式 `decisionLayout: external` 才使用跨区回流。
- `emphasis` 用 `match/role` 突出关键交互。带标题或阶段时，自动图例取自明确匹配的 `roles`；也可用 `legend: true` 启用或 `false` 关闭。自定义写法见 Agent–Skill 配置的 `legend.items`（角色与标签）及 `legend.lines`（箭头线型与含义）。仅绘制图上出现的色彩与线型，普通标题可单独使用。

复杂图应让 Mermaid 箭头标签保持短动作，将长说明写入卡片。阶段与卡片锚点找不到或不唯一时立即报错，不把说明贴到任意消息。每组配置最多 30 项；自动留白是起点，实际排版仍需打开预览确认。跨区连线或复杂多分支若拥挤，局部调配置或拆图。

`timingsMs.style` 单独记录原生样式处理；不增加转换或渲染进程。只交付实际生成的格式；使用了设计配置时把 `.design.json` 与 `.mmd` 一并保留，便于复现。

## 环境与失败处理

- 脚本直接以 Node 启动 CLI，不经 shell，支持中文与空格路径；可用 `EXCALIDRAW_CLI_PATH` 指定官方 CLI 的 `dist/main.js`。
- 浏览器由 CLI 自动发现；找不到时传 `--browser-path "<浏览器可执行文件>"`，或使用 `EXCALIDRAW_BROWSER_PATH`。不修改用户浏览器配置。
- macOS 的 Codex 命令沙箱（`CODEX_SANDBOX=seatbelt`）会阻止部分浏览器启动所需的系统服务。脚本会在启动浏览器前报 `CODEX_MACOS_RENDER_SANDBOX`。对当前 `build`、`render`、`decorate` 或 `doctor --smoke` 使用单次命令审批（`exec_command` 的 `sandbox_permissions: "require_escalated"`）。普通 `doctor` 仍可在沙箱内检查 Node 和 CLI。
- 官方 CLI 按需加载并缓存小赖手写字。离线可用 `--fonts-url "<本地字体目录>"` 或 `EXCALIDRAW_FONTS_URL` 指向与官方字体文件结构一致的目录，也可指定镜像。默认导出遇到字体回退会报错，修正字体来源后再导出。`--fonts-url none` 仅在用户明确接受系统字体时使用。
- 文件默认不覆盖。修订自己的输出时用 `--force`。转换与渲染先在系统临时目录完成，验证成功后才复制到交付目录，结束自动清理临时文件。
- 失败时按报错修正语法或环境，再重试一次；仍失败就如实报告具体错误和已产出的格式。不要默默只生成 SVG，也不要把不存在的 `.excalidraw` 列为交付物。
- 用户指定了目录时用该目录。默认用 Node.js 的 `os.tmpdir()` 找到系统临时目录，在其下的 `xin-sketchmind` 创建独立的本次输出子目录。把 Mermaid、设计配置和编辑后的画布放在这里，并用该子目录下的路径作为 `--out`。回复使用已验证预览的绝对路径。系统可能清理临时目录，需长期保留时使用用户指定目录。

官方依据：[CLI](https://plus.excalidraw.com/docs/cli)、[Mermaid 转换](https://plus.excalidraw.com/docs/cli/mermaid)、[渲染与中文字体](https://plus.excalidraw.com/docs/cli/rendering)。
