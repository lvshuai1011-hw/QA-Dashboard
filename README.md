# 回归工作台

智能体回归工作流的纯前端控制台。使用 React 18、Vite 和 TypeScript，所有页面与操作均基于本地合成 mock 数据，无后端、外部 CDN、外部字体、UI 组件库或图表库。

## 启动

需要 Node.js 18+ 和 pnpm 9。

```bash
pnpm install
pnpm dev
```

打开终端输出的地址，默认是 `http://127.0.0.1:5173`。

如果本机尚未启用 pnpm，可先运行 `corepack enable`，或将命令替换为 `corepack pnpm install`、`corepack pnpm dev`。

## 构建

```bash
pnpm build
pnpm preview
```

`pnpm build` 会分别检查应用与 Vite 配置的 TypeScript 类型，再生成 `dist/`。部署时需要将未知路径回退到 `index.html`，以支持 BrowserRouter 的直达链接。

## 页面与路由

| 页面 | 路由 | 主要内容 |
| --- | --- | --- |
| 版本 | `/versions` | 概览、版本表、历史准确率、新建批跑 |
| 版本详情 | `/versions/:versionId` | 步骤时间线、逐题判定、根因与 diff、报告、运行台账、登记冻结 |
| 定时 | `/schedule` | 每日计划、开关与时间、上次结果、触发记录 |
| 资产 | `/assets` | 仓库状态、分类改动、只读 diff、上传与版本记录 |
| 题库 | `/questions` | 搜索筛选、全列编辑、新增删除、xlsx 导入流程、备份恢复 |
| 环境 | `/environments` | 环境增删复制、默认环境、脱敏表单、三项连接检查 |
| 设置 | `/settings` | 工作目录、执行器、并发、预算、超时与校验 |

推荐直接查看：

- `/versions/v8`：完整判定、2 道回退、根因修改和 HTML 报告。
- `/versions/v7`：Markdown 报告回退。
- `/versions/v6`：人工根因审核与登记冻结流程。
- `/versions/v3`：待运行空态。

## Mock 数据与结构

- `src/data/mock.ts`：79 道题（TC-001…TC-079）、v3–v9 版本、判定理由、根因聚类、diff、运行与定时记录、环境、设置、HTML/Markdown 报告。
- `src/data/store.tsx`：页面共享的前端状态与写操作，模拟后续 API 的数据访问层。
- `src/types.ts`：版本、判定、题库、环境等数据契约。
- `src/pages/`：六个页面及版本详情、题库子组件。
- `src/components/`：导航、通用控件、弹窗抽屉、分页与内联 SVG 图表。
- `src/styles.css`：CSS 变量与全部样式。

准确率统一由 `PASS / (PASS + FAIL)` 计算。按此公式，v8 的 47 PASS、29 FAIL 对应 **61.8%**；需求示例中的 62.3% 与这组计数不一致。ENV 和 MISSING 不进入准确率分母，回退按“基线 PASS 且本版 FAIL”标记。

## 后续接真实接口的位置

建议保持 `src/types.ts` 的视图数据契约，在 `src/data/` 下以 API repository 替换 mock repository，并让 `store.tsx` 改为异步请求与缓存状态。需要接入：

1. **版本与批跑**：版本列表/详情、创建批跑、实时进度、失败与回退集合、执行器选项。
2. **逐题判定**：分页、搜索筛选、完整理由、模型值与实算值、GT 纠正、证据文件下载、单题及系统侧重跑。
3. **根因与资产**：聚类与采纳审核、资产仓 HEAD/dirty、文件 diff、人工上传登记、sha256 校验和冻结。
4. **报告与台账**：HTML 报告地址、Markdown 回退、报告导出、运行及定时触发记录。
5. **定时计划**：读取/保存开关和时间、立即触发、跳过与失败原因。
6. **题库**：分页 CRUD、test_id 服务端唯一约束、xlsx 实际解析、sheet 列表、列映射、冲突 diff、合并/替换、备份与恢复。当前导入仅模拟交互，不解析文件内容。
7. **环境与设置**：配置读写、密码保密提交语义、设为默认、真实连接检查、路径与预算校验。
8. **通用状态**：将 mock 的定时成功反馈替换为请求加载、接口错误、冲突处理和权限状态。

所有 hostname 均使用 `.example` 保留域名，路径、账号、哈希、版本和报告均为合成内容。
