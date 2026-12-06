# Gate A 余项与外部门「先代码审查」推进计划（批次 698）

## 一、摘要

本批按支书口径「外部门里能用代码测试的，先用代码审查与自动执行来检查」推进两件事：

1. **Gate A 余项**：在工作分工登记考察对象 → 考察上传 → 纪检确认 → 提交归档，用一次性脚本在真实服务上走通并落证据；有缺陷则按最小改动修。
2. **外部门 5 项先做代码审查**：`L-02` 部署件、`CI/nightly` 分片、`SMTP` 通道、`M-01` 手机验收台、`/signoff` 签收页。能机检/脚本验的当场验；只有「真实 Linux systemd/useradd/nginx、第三方邮件账号、真人手机、真人签收」留外部门。

**不追求**：本批不关闭任何外部门条目，只把「代码能证明的部分」做实，并把剩余外部门收窄到真正需要人或外部账号的动作。

## 二、现状（已核对的事实）

| 项 | 现状 | 证据位置 |
|---|---|---|
| Gate A 考察 | 新建活动的工作组 `workgroup_members` 为 0，纪检代录被 403「考察对象不是该考察父工作组成员」 | `server/security/gates/gates.js` `_inspectionPersonMembershipDeny`；审查库 `workgroups` 查询 |
| 工作组加人 | `POST /workgroups/:id/members`，role 只接受组织者/深度参与者（`deep`），支书可管理 | `server/routes/resources/workgroup-routes.js:226` |
| 归档 | `POST /activities/:id/archive` 幂等：置 `archived`、建归档记录、归档通知、完成任务 | `server/routes/resources/index.js:155` |
| 现有测试 | `inspection-loop-e2e.test.mjs` 覆盖组长上传考察的 UI 闭环；**未覆盖**「加工作组成员 → 纪检代录 → 确认 → 归档」 | `server/test/inspection-loop-e2e.test.mjs` |
| L-02 | `verify-linux.sh` 覆盖 7 步容器可验证项；`verify-templates.mjs` 静态校验 systemd/nginx/cron/logrotate；CI `install-linux` 用 `INSTALL_NO_SERVICE=1`，跳过 useradd/systemd/cron | `deploy/verify-linux.sh`、`deploy/verify-templates.mjs`、`.github/workflows/daily.yml:62` |
| L-02 疑似缺陷 | `install.sh` 的 env 模板把 `#` 注释写在 `LOGIN_PASSWORD=` 同一行；systemd `EnvironmentFile` 不支持行内注释，真机会把空格与注释算进口令 | `deploy/install.sh:83` |
| nightly | 四片 workflow 已具备；历史失败停在「安装 Playwright 浏览器」步（环境类） | `.github/workflows/nightly.yml:50` |
| SMTP | `verify-smtp.mjs` 已有真实协议三样本（本地 sink）；EA 写「加 `--remote` 复跑」，脚本实际没有 `--remote` | `server/scripts/verify-smtp.mjs`、`ENGINEERING_ASSESSMENT §四` |
| M-01 | 验收台 `/mobile` 需人点「完成」；页面文案声称「自动化 375/390 读数作为对照」，代码未实现 | `server/scripts/acceptance-server.mjs:69` |
| 签收 | `/signoff` 页存在，提交不校验账号/日期/勾选页数 | `server/scripts/acceptance-server.mjs:95` |

## 三、批内决策（来自支书两轮选择）

1. **范围**：五项全部先做代码审查；能自动执行的当场执行。
2. **签收页形态**：保持验收台（`npm run acceptance` 的 `/signoff`），不引入产品路由。
3. **nightly**：代码审查＋本机 **1 片实跑**＋分片覆盖机检；四片全跑留夜间/发布前。
4. **Gate A 验证形式**：一次性脚本＋证据，不新增正式测试文件、不挤占 daily/guards 预算。
5. **缺陷处置**：判据/命令/模板类小缺陷本批直接修；涉及权限与产品行为只登记。

## 四、改动清单（按工作流）

### A. Gate A 闭环验证（不新增仓库文件）

- 在系统临时目录写一次性脚本（不入库），用 `fetch` 调真实服务：
  1. 支书登录 → `POST /api/v1/activities` 建一场验证活动（拿到 `id`；服务端自动建 `wg-activity-<id>`）。
  2. `POST /api/v1/workgroups/wg-activity-<id>/members`，body `{ personId: '2400012345', role: 'deep' }`。
  3. 纪检登录 → `POST /api/v1/inspections`，行形状照种子：`sourceType:'activity'`、`activityId`、`personId`、`level`、`role`（考察内容）、`recordedBy`、`recordedAt`、`status:'pending'`。
  4. 支书登录 → 对考察记录 `PATCH` 为 `confirmed`（自确认禁令：上传人与确认人必须不同）。
  5. 支书 → `POST /api/v1/activities/<id>/archive`（幂等）。
  6. 断言：考察记录 `status=confirmed`；活动 `archived=true`；该活动未完成任务全部 `completed`；`archiveRecords` 有对应记录；材料页「考察」显示已收。
- 读数落 `.ctx/evidence/2026-12-04/gate-a-loop.md`（只写步骤、HTTP 状态、断言结果、耗时；不写 token）。
- 若链路任一步 4xx/5xx：先定位根因；判据类小缺陷按第五节规则修，权限/产品行为登记 `REVIEW_QUEUE` 或丙部。

### B. L-02 部署件代码审查（先审后跑）

- 审读：`deploy/install.sh`（全文）、`update.sh`、`install.ps1`、`doctor.mjs`、`verify-linux.sh`、`nginx.sample.conf`、`backup-cron.example`。
- **确定要修**：`install.sh` 的 `LOGIN_PASSWORD=` 行去掉行内注释，注释单列；避免 systemd `EnvironmentFile` 把注释算进口令。
- **审查中确认再修**（最小改动）：`rsync` 缺失时 `cp -a` 兜底可能把 `data.db` 带进安装目录；若确认，改为「无 rsync 直接失败并提示」或兜底后按白名单清理。
- **加一条静态机检**：`deploy/verify-templates.mjs` 增加「env 模板赋值行不得含行内 `#`」断言（该脚本已在 `verify-linux.sh` 第⑦步与 CI `deploy-verify` 中消费，不进 guards 预算）。
- 运行：`bash deploy/verify-linux.sh`（Git Bash；Windows 路径转换已在脚本内处理）＋ `node deploy/verify-templates.mjs`。
- 仍留外部门：真实 Linux 的 `useradd` / `systemctl` / cron / nginx 反代。

### C. CI / nightly 代码审查

- 审读 `.github/workflows/daily.yml`、`nightly.yml`、`server/run-suite.mjs`、`server/test/sweep-shard.mjs`、`suite-shard.test.mjs`。
- **确定要修**：`nightly.yml` 的 Playwright 安装步加最多 3 次重试（每次间隔 15s），失败仍红；解决历史「环境类停在安装浏览器」的脆弱点。
- 运行：`node --test test/suite-shard.test.mjs`；本机 `SWEEP_SHARD=1` 实跑一片（临时 `DB_PATH`/`UPLOAD_DIR`，`DISABLE_PASSWORD_CHECK=1`，`PORT=3000`），读数落 `.ctx/evidence/2026-12-04/nightly-shard1.md`。
- 仍留外部门：真实 Actions 四片 run id（须支书授权 push 后才能取）。

### D. SMTP 通道

- `verify-smtp.mjs` 增加 `--remote`：读取 `SMTP_HOST/PORT/USER/PASS/FROM` 与 `SMTP_TO` 发 1 封真实邮件；缺任一变量时以非 0 退出并打印缺失清单（不假发、不吞错）。
- 运行：默认本地 sink 三样本（正常/认证失败/超时）；`--remote` 在无凭据时验证「明确拒绝」路径。
- 仍留外部门：第三方服务商实投（需支书提供 `SMTP_*`）。

### E. M-01 / 签收验收台

- `acceptance-server.mjs`：
  - `/mobile` 记录增加「手机档视图」判定（视口宽 320–480 记「是」，否则「否」），避免 1542×705 这类读数被误当 M-01 通过。
  - 删掉「自动化 375/390 读数」的未实现承诺，改为事实描述。
  - `/api/signoff` 增加必填校验：账号、日期、至少勾选 1 页；不满足返回 400，且**不写证据**（不制造假签收）。
- 自动化对照（不入库）：一次性 Playwright 脚本以 375×812 / 390×844 打开 `/mobile` 页面与三个任务入口页，采集「无横向滚动 / 可点区 ≥44px」，只写 `.ctx/evidence/2026-12-04/mobile-auto.md`；**不 POST** `/api/mobile` 或 `/api/signoff`（避免伪造「人类完成」）。
- 运行：GET `/mobile`、`/signoff` 均 200；空提交 `/api/signoff` 返回 400；带字段提交**不做**（留真人）。
- 仍留外部门：真机手机三任务点击、真人签收。

## 五、缺陷处置规则

- 直接修：模板/命令/校验缺失、文案与实现不一致、机检可复现的小缺陷；每处最小改动，不顺手重构。
- 只登记：放宽写门、改产品行为、涉及角色权限的取舍 → `REVIEW_QUEUE` 或丙部，等支书裁定。
- 每修一处，必须在执行日志写「为什么 / 边界 / 读数」。

## 六、验收与读数（收尾必须全绿）

| 命令 | 通过判据 |
|---|---|
| 一次性 Gate A 脚本 | 5 步全 2xx，考察 confirmed、活动 archived、任务全 completed、归档记录在 |
| `bash deploy/verify-linux.sh` | 7 步 exit 0 |
| `node deploy/verify-templates.mjs` | 0 problems（含新增 env 断言） |
| `node scripts/verify-smtp.mjs` | 3/3；`--remote` 缺凭据时非 0 且打印缺失项 |
| `node --test test/suite-shard.test.mjs` | 全绿 |
| `SWEEP_SHARD=1 node run-suite.mjs` | 片 1 全绿（读数落证据） |
| 验收台 GET `/mobile`、`/signoff` | 200；空签收 POST 400 |
| `npm run test:changed -- --since HEAD` | 全绿 |
| `npm run test:daily` | 270 全绿 |
| `node scripts/check-batch-commits.mjs --limit 1` | 违规 0 |

## 七、批次与提交

- 一次指令 = 一个批次 = 一条 commit：**批次 698**；不 push（`D-935`）。
- message 五段：`批次 698｜外部门代码审查…｜改动面｜验证读数｜D/任务号`；body 必须有 `指令：` 与 `资产命中：`（引 `D-951` / `EA §四`）。
- 台账：执行日志批次 698；`ACTIVE_CONTEXT` §0/§3 与 `EA §四` 更新读数（外部门仍保留，不假关闭）；`TIMESTAMPS` 登记改动的 `.md`；如产生裁定，追加当月决策日志。

## 八、假设、边界与回滚

- 假设：审查库或临时库可写；工作组成员 role 用 `deep`（普通参与者不允许进工作组）。
- 边界：不动权限门、不动产品页面形态；验收台属开发工具，非产品路由；自动化证据不得混入「人类完成」文件。
- 回滚：本批改动集中在 `deploy/**`、`server/scripts/**`、`.github/workflows/nightly.yml` 与台账；`git revert <hash>` 可整体回退，无数据迁移。
- 仍留外部门（不因本批改变）：L-02 真机 systemd/useradd/cron/nginx；CI 四片 run id；SMTP 第三方实投；M-01 真机；真人签收。
