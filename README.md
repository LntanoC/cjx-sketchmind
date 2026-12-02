# cjx-sketchmind v1.5

彩色手绘技术与产品图解 Skill，可在 Codex 等支持本地技能和命令执行的编码助手中使用。默认通过免费的官方 Excalidraw CLI 生成原生画布和 PNG，SVG 按需导出，不需要 MCP、Plus 或 API Key。

问“查书名时，谁管缓存、谁查书目库？”时，用[角色交互图](templates/role-map.excalidraw)看各方职责和传递的信息。问“我输入 `B17` 后，怎么拿到《小王子》？”时，用[单次调用图](templates/role-interaction.excalidraw)从上往下读，顶部仍是同一组角色。如果接着问“回填时写了什么”，只放大那一条消息，沿用 `B17 →《小王子》` 这个例子。[角色图预览](docs/images/role-map.png) · [调用图预览](docs/images/role-interaction.png)

解释“任务 B 什么时候轮到执行”时，可以跟着同一张黄色任务卡，看它到达、排队、被工作线程取走。可直接复用[三格任务卡模板](templates/scenario-task-card.excalidraw)；概念对照、物件类比和跨会话读写的画法见[场景构图指南](references/scenario-composition.md)。

系统架构图默认先展示真实组件、层级、边界及连接，采用彩色手绘白板风格；示例系统和实际项目必须区分。详见 [架构构图指南](references/architecture-composition.md)。

支持业务流程、系统流程、功能清单、低保真原型和静态甘特图。多角色业务用连续平行泳道展示交接。可直接编辑[订单列表与详情页](templates/product-wireframe.excalidraw)的页面控件，或调整[按周排期模板](templates/product-gantt.excalidraw)的任务条和里程碑。模板选型见[产品图指南](references/product-diagrams.md)。

## 系统架构

![cjx-sketchmind 系统架构与一次绘图请求的处理流程](docs/images/cjx-sketchmind-architecture.png)

## 工作流程

![工作流程动画：理解需求、设计图示、生成画布、检查交付](docs/images/workflow.gif)

先理解问题并整理知识，再选择合适的场景或图示；通过本地工具生成可编辑画布和预览，最后检查内容及排版。动画展示默认路径，具体步骤会根据任务调整。

静态版本：[查看完整流程图](docs/images/workflow.png)；[可编辑画布](docs/images/workflow.excalidraw)；[Mermaid 源文件](docs/images/workflow.mmd)。需要重新生成时，安装 Pillow 后运行 `python scripts/readme-workflow.py`。

## 本机使用

默认安装位置为 `%USERPROFILE%\.codex\skills\cjx-sketchmind`。安装后可以这样提问：

> 用 cjx-sketchmind 画我的系统架构图，输出原生 Excalidraw 和预览，按当前代码说明模块边界。

环境要求：Node.js >=22、现有 Chrome / Chromium / Edge / Firefox。初始化与完整自检：

```powershell
./scripts/setup.ps1
```

自检覆盖中文与空格路径、原生图元转换、SVG 和 PNG 渲染。使用本机已有浏览器；中文默认采用小赖手写字，CLI 按需加载并缓存字体。离线环境可用 `EXCALIDRAW_FONTS_URL` 指向本地字体目录。

环境已就绪时直接绘图，不在每次绘图前重复安装或完整自检。默认先给一张核心图和简短解释，分幕、动画与独立讲解文档按任务需要追加。

## 复制安装到其他环境

```powershell
./install.ps1
```

默认复制技能入口、安装与绘图脚本、参考指南、模板及指南引用的 PNG 示例，再配置本地 CLI。仓库保管 README 展示素材、维护脚本、测试和[历史性能记录](docs/usage-and-performance.md)。已有安装按运行时文件更新，其他已有文件保留。`-SkipSetup` 只复制文件；`scripts/setup.ps1 -SkipSmoke` 只检查依赖及 CLI 版本。

只有明确要装到其他客户端时才指定其技能根目录，例如：

```powershell
./install.ps1 -InstallRoot "$env:USERPROFILE/.dsh/skills"
```

此更新不会自动写入 DSH。安装后需由对应客户端重新发现技能。

## 手动生成

以技能目录为当前位置：

```powershell
node ./scripts/excalidraw.mjs build ./templates/architecture.mmd --out "<交付目录>/01-overview"
node ./scripts/excalidraw.mjs render "<原图>.excalidraw" --out "<交付目录>/原图预览"
# 完整导出：保留原生画布，同时生成 SVG 和 PNG
node ./scripts/excalidraw.mjs build ./templates/architecture.mmd --out "<交付目录>/完整图" --preview both
# 已有原生图补 SVG：无需重新转换 Mermaid
node ./scripts/excalidraw.mjs render "<原图>.excalidraw" --out "<交付目录>/矢量预览" --preview svg
```

生成的 `.excalidraw` 可拖入 https://excalidraw.com/ 继续编辑。JSON 返回本轮输出清单及 `timingsMs` 分阶段耗时。详细参数、中文字体、原图修订与失败处理见 [本地执行说明](references/excalidraw-local.md)。图解与动画策略由 [SKILL.md](SKILL.md) 定义。

## 彩色教学图与设计配置

新图自动应用语义配色与原生样式。交互图需要阶段、内容卡片、编号、重点和修正分支时，可复用示例配置：

```powershell
node ./scripts/excalidraw.mjs build ./templates/agent-skill.mmd --design ./templates/agent-skill.design.json --out "<交付目录>/agent-skill"
# 明确要求美化已有图时，创建新副本；原始画布不变
node ./scripts/excalidraw.mjs decorate "<原图>.excalidraw" --design "<配置>.design.json" --out "<交付目录>/styled"
# 保留转换器的原始样式
node ./scripts/excalidraw.mjs build ./templates/architecture.mmd --plain --out "<交付目录>/plain"
```

12 项规则见 [视觉规范](references/visual-style.md)，配置字段和行为边界见 [本地执行说明](references/excalidraw-local.md)。样式处理在本地内存中完成，不额外启动浏览器；生成后的预览仍需查看检查。普通 `render` 始终保留现有图样式。

在仓库根目录运行 `node --test`，检查样式、图例、绑定及导出失败后的文件恢复。

## 许可证

本项目采用 [MIT 许可证](LICENSE)。
