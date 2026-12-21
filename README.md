# VSA 智能体回归控制台

一个桌面优先的纯前端控制台，覆盖版本批跑、逐题判定、失败聚类、根因与修改联动审核、资产差异、题库导入、环境配置与定时计划。所有业务数据均为合成 mock，不包含真实题目、主机、账号或客户信息。

## 运行

要求：Node.js 20+、pnpm 9+。

```bash
pnpm install
pnpm dev
```

打开终端输出的本地地址。生产构建与测试：

```bash
pnpm build
pnpm preview
pnpm test
```

无外部 CDN、外部字体或在线服务依赖。依赖安装完成后可离线开发运行；页面也可安装为桌面应用。

## 路由

使用 Hash 路由，静态部署不需要服务端 rewrite：

| 路由 | 页面 |
| --- | --- |
| `#/versions` | 版本首页、运行概览、版本表、新建批跑 |
| `#/versions/v8` | 版本详情：失败分析（聚类—证据—根因—diff—整组复跑）、全部判定、报告、运行、冻结登记 |
| `#/versions/v7` | Markdown 报告回退示例 |
| `#/versions/v6` | 报告空态示例 |
| `#/schedule` | 每日计划、开关、时间、上次结果、触发记录 |
| `#/assets` | 仓库状态、分类改动文件、只读 diff、上传记录 |
| `#/questions` | 题库搜索筛选、新增编辑删除、xlsx 导入、备份恢复 |
| `#/environments` | 环境增删复制、默认环境、密码脱敏、三项 mock 连接检查 |
| `#/settings` | 工作目录、执行器、并发、预算、超时与保存校验 |

## 数据与代码结构

- `src/data/types.ts`：版本、判定、题库、环境、设置等 TypeScript 类型。
- `src/data/mock.ts`：唯一合成 mock 数据入口，包含 79 题及 v6 / v7 / v8 判定。
- `src/utils/workflow.ts`：准确率、回退、重复题号、题库差异与合并规则。
- `src/pages/`：六个业务模块及版本详情。
- `src/components/`：导航外壳、图标、弹窗、抽屉、表格通用状态与反馈组件。
- `src/styles.css`、`src/pages.css`：CSS 变量与全部界面样式。
- `src/tests/workflow.test.ts`：核心规则单元测试。

准确率严格采用 `PASS / (PASS + FAIL)`。因此 v8 的 47 PASS、29 FAIL 显示为 **61.8%**，而非需求示例中的 62.3%；v7 为 57.9%。回退仅指基线 PASS 且本版 FAIL。

## 后续接真实接口的位置

建议保留 `src/data/types.ts` 作为前端契约，在 `src/data/` 新增 API adapter，并替换以下读写点：

1. **版本与批跑**：`src/App.tsx` 中 `versions` 状态；`VersionsPage` 的新建提交；`VersionDetailPage` 的审核、系统重跑与冻结登记。
2. **判定、聚类与证据**：`src/data/mock.ts` 的 `getJudgements()` 和 `rootClusters` 数据；失败分析工作台将统一问题、组内判定、根因证据、对应 diff 与整组复跑关联展示，逐题抽屉中的证据文件列表可替换为签名下载地址。
3. **报告与运行台账**：`ReportTab` 的内嵌 HTML / Markdown 回退；`RunsTab` 的台账与重跑结果轮询。
4. **定时计划**：`SchedulePage` 的开关、时间保存、手动触发和触发记录。
5. **资产仓**：`AssetsPage` 的仓库状态、文件分类、只读 diff 与上传记录；界面不包含代码编辑或 Git 提交。
6. **题库**：`QuestionsPage` 的主表 CRUD、备份恢复及导入提交。xlsx 已在浏览器内真实解析，Sheet 必须手动选择；接入后端时可复用解析预览，再将确认结果提交 API。
7. **环境与设置**：`EnvironmentsPage`、`SettingsPage` 的保存与校验。当前“测试连接”是明确的 mock 预检，不发起真实网络请求；密码留空保持原值的表单语义可保留。

当前业务修改仅保存在 React 内存中，**刷新页面会恢复初始 mock**，不会同步到其他设备，也不会写入真实配置文件。

## 已验证

- `pnpm build` 与 `pnpm test` 通过。
- 浏览器验证六个导航、新建批跑、回退筛选、证据抽屉、根因审核、报告、重跑、冻结、定时、资产筛选、题库新增、真实 xlsx 导入、环境检查和设置校验。
- 1440px 桌面视口已完成视觉检查，浏览器无运行错误或 404；宽表格在自身容器内滚动。
