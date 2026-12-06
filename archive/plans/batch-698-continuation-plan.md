# 批次 698 续推计划：跨盘打包修复 ＋ 外部门剩余代码审查

## 一、摘要

上一轮已按批准计划改了四处部署件，并在 `verify-linux.sh` 第⑥步（打包）遇到 Windows Git Bash 跨盘失败：临时目录在 C 盘、仓库在 D 盘，`path.relative` 返回绝对路径，`package.mjs --out` 又把它拼到仓库根下，得到 `D:\repo\C:\Users\...\pkg`。

本计划先修这个真实缺陷，再把批次 698 剩余四项（CI/nightly、SMTP、M-01/签收、Gate A 闭环）做完，全部读数写进**同一条 commit**。

## 二、当前状态（未提交改动已在盘上）

| 文件 | 已改内容 | 验证情况 |
|---|---|---|
| `deploy/install.sh` | env 模板赋值行去掉行内 `#`；`rsync` 缺失时明确失败，不再用 `cp -a` 兜底（防覆盖 data.db） | `bash -n` 通过 |
| `deploy/update.sh` | 顶部增加 `rsync` 存在性检查 | `bash -n` 通过 |
| `deploy/verify-templates.mjs` | 新增「env 模板赋值行不得含行内 `#`」断言 | **24 项全通过** |
| `deploy/env.production.example` | 4 处行内注释移到上一行 | 同上 |
| `deploy/verify-linux.sh` | 未改（第⑥步跨盘失败） | ①–⑤ 通过；⑥ 失败 |

失败原文：`ENOENT: no such file or directory, mkdir 'D:\GitHub\GSM1921-SOP\C:\Users\储子禾\CODEX~1\tmp\...\pkg'`。

## 三、批内决策（支书本轮选择）

1. **跨盘修法**：`package.mjs` 支持绝对 `--out`；`verify-linux.sh` 直接传 `$TMP_WIN/pkg`，删除相对路径换算。
2. **提交粒度**：本批全部完成后一条 commit（批次 698），不拆。
3. **Windows 本机口径**：修好后 `verify-linux.sh` 7/7；若仍出现 Windows-only 差异，按步记录并以 Linux CI 为最终判据，不假绿。

## 四、改动清单

### 1. 修跨盘打包（本轮新确定的缺陷）

- `deploy/package.mjs:31-32`：
  - 取 `outValue` 后判断 `path.isAbsolute(outValue)`：绝对路径直接作为 `OUT_DIR`，相对路径仍 `path.join(ROOT, outValue)`；保持原有默认 `dist/` 行为。
  - 更新文件头用法注释：`--out <目录>` 同时接受绝对路径。
- `deploy/verify-linux.sh:141-146`：
  - 删除 `PKG_REL` 的 `path.relative` 计算；
  - 直接 `node deploy/package.mjs --out "$TMP_WIN/pkg"`；
  - 注释改为「`--out` 支持绝对路径（批次 698 修跨盘）」。
- 不改 `tar` 步骤（已用 `cwd: OUT_DIR` + 相对文件名，跨盘无关）。

### 2. CI / nightly

- `.github/workflows/nightly.yml`：Playwright 安装步改为最多 3 次重试（每次间隔 15s），第 3 次仍失败则 step 失败；不设 `continue-on-error`。
- 运行 `cd server; node --test test/suite-shard.test.mjs`。
- 本机片 1 实跑：`DISABLE_PASSWORD_CHECK=1`、`SWEEP_SHARD=1`、`PORT=3000`、临时 `DB_PATH`/`UPLOAD_DIR`，`node run-suite.mjs`；读数落 `.ctx/evidence/2026-12-04/nightly-shard1.md`。

### 3. SMTP

- `server/scripts/verify-smtp.mjs`：
  - 解析 `--remote`；读取 `SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS/SMTP_FROM` 与 `SMTP_TO`；
  - 缺任一变量：打印缺失清单并以非 0 退出（不假发、不写「通过」证据）；
  - 齐备：走 `services/mailer.js` 发 1 封，读数照现有 `smtp.md` 格式追加「远端」段。
- 运行：默认本地 sink 三样本 3/3；`--remote` 在无凭据时验证明确失败路径。

### 4. M-01 / 签收验收台

- `server/scripts/acceptance-server.mjs`：
  - `/api/mobile` 写入增加「手机档视图」判定（视口宽 320–480 记「是」，否则「否」），避免宽屏读数被当 M-01 通过；
  - `/mobile` 页文案删除「自动化 375/390 读数」的未实现承诺；
  - `/api/signoff` 增加必填校验：账号、日期、至少勾选 1 页；不满足返回 400 且**不写证据**。
- 一次性 Playwright 脚本（临时目录，不入库）：375×812 / 390×844 打开 `/mobile` 与三个任务入口页，采集「无横向滚动 / 可点区 ≥44」，只写 `.ctx/evidence/2026-12-04/mobile-auto.md`；**不 POST** `/api/mobile` 或 `/api/signoff`。

### 5. Gate A 闭环

- 一次性脚本（临时目录，不入库），对真实服务执行：
  1. 支书登录 → 建验证活动（服务端自动建 `wg-activity-<id>`）；
  2. `POST /api/v1/workgroups/wg-activity-<id>/members` `{ personId:'2400012345', role:'deep' }`；
  3. 纪检登录 → `POST /api/v1/inspections`（行形状照种子，`status:'pending'`）；
  4. 支书 `PATCH` 考察记录为 `confirmed`（上传人与确认人不同）；
  5. 支书 `POST /api/v1/activities/<id>/archive`；
  6. 断言：考察 `confirmed`、活动 `archived=true`、该活动任务全 `completed`、`archiveRecords` 有记录。
- 读数落 `.ctx/evidence/2026-12-04/gate-a-loop.md`（不含 token）。
- 若任一步失败：判据/命令类小缺陷直接修；权限与产品行为只登记。

### 6. 台账与提交

- 执行日志批次 698（为什么 / 边界 / 读数）；`ACTIVE_CONTEXT` §0/§3；`EA §四` 更新读数但不关闭外部门；`TIMESTAMPS` 登记改动的 `.md`；如产生裁定追加当月决策日志。
- 一条 commit：`批次 698｜外部门代码审查…｜改动面｜验证读数｜D/任务号`；body 含 `指令：` 与 `资产命中：`；不 push（`D-935`）。

## 五、验收读数

| 命令 | 判据 |
|---|---|
| `node deploy/verify-templates.mjs` | 24 项全通过（含 env 无行内注释） |
| `bash deploy/verify-linux.sh`（Git Bash） | **7/7** |
| `node --test test/suite-shard.test.mjs` | 全绿 |
| `SWEEP_SHARD=1 node run-suite.mjs` | 片 1 全绿 |
| `node scripts/verify-smtp.mjs` | 3/3；`--remote` 缺凭据非 0 |
| Gate A 脚本 | 5 步 2xx ＋ 四项断言 |
| 验收台 GET `/mobile` `/signoff` | 200；空签收 POST 400 |
| `npm run test:changed -- --since HEAD` | 全绿 |
| `npm run test:daily` | 270 全绿 |
| `check-batch-commits --limit 1` | 违规 0 |

## 六、边界与回滚

- 不改权限门、不改产品页面形态；验收台属开发工具；证据不得混入「人类完成」文件。
- 回滚：改动集中在 `deploy/**`、`server/scripts/**`、`.github/workflows/nightly.yml` 与台账；`git revert <hash>` 整体回退，无数据迁移。
- 仍留外部门：L-02 真机 systemd/useradd/cron/nginx；CI 四片 run id；SMTP 第三方实投；M-01 真机；真人签收。
