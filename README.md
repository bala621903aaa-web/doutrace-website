# 抖忆 DouTrace 官网（`doutrace.top`）

抖忆（DouTrace）桌面端官方产品介绍站，完整沿用桌面端「暖纸 · Plop 手绘」视觉体系、自有字体「抖忆圆体」（改自 Maple Mono CN）与 Sketchpop（均遵循 SIL OFL 1.1），以及品牌小人「汉堡」与「嘟嘟」。

- 线上域名：`https://doutrace.top`（ICP 备案号：`苏ICP备2026040059号-2`）
- 联系邮箱：`bala621903aaa@gmail.com`

## 本地开发

```bash
npm install
npm run dev      # 本地预览
npm run check    # TypeScript 类型检查
npm run build    # 生成纯静态产物 dist/
```

## 阶段 1：ICP 备案期间（Cloudflare Pages 预览）

> **重要提醒**：在腾讯云 ICP 备案审核通过前，**切勿**把 `doutrace.top` 绑定到 Cloudflare Pages，也不要更改域名的 NS 服务器，避免管局以「未备案先上线」驳回。

1. 打开 Cloudflare 控制台 → **Workers & Pages → 创建 → Pages → 连接到 Git**。
2. 选择本仓库 `bala621903aaa-web/doutrace-website`：
   - 生产分支：`main`
   - 构建命令：`npm run build`
   - 构建输出目录：`dist`
3. 使用 Cloudflare 自动分配的 `https://<project>.pages.dev` 域名随时预览验收。

> 本阶段 `main` 上的 GitHub Actions 也会跑：`.github/workflows/deploy-tencent.yml` 会完成类型检查、脚本测试与构建，但因为还没配部署 Secrets，deploy job 会以「缺 secret」失败（设计如此，不允许静默跳过成功）。备案通过、服务器与 Secrets 就绪后才会变成绿色。

## 阶段 2：备案通过后（生产部署至腾讯云服务器）

线上入口：`https://doutrace.top`（`www.doutrace.top` 301 跳转主域）。Web 服务为 Nginx，配置见 `deploy/nginx.conf`（静态根目录 `/var/www/doutrace/current`），证书由 certbot 签发于 `/etc/letsencrypt/live/doutrace.top/`。

1. **填入真实备案号**：编辑 `src/site.config.ts`，填写 `icpNumber`（以及办理完公安联网备案后的 `mpsNumber` / `mpsCode`），提交推送即可自动渲染页脚备案链接。
2. **安全组与 DNS**：
   - 腾讯云安全组放行入站 `80` / `443`（SSH 端口按需放行给运维）。
   - DNSPod 添加 `@` 与 `www` 两条 **A 记录**，指向服务器公网 IP。

### 服务器一次性准备（root 执行）

```bash
# 1. 专用部署账号：无 sudo，只能以强制命令方式登录
useradd --create-home --shell /bin/sh doutrace-deploy

# 2. 站点目录：/var/www/doutrace 与 releases 归部署账号所有
install -d -o doutrace-deploy -g doutrace-deploy -m 0755 /var/www/doutrace
install -d -o doutrace-deploy -g doutrace-deploy -m 0755 /var/www/doutrace/releases

# 3. 接收脚本：root 所有、0644 不可写，部署账号只读可执行
install -o root -g root -m 0755 deploy/doutrace-deploy.py /usr/local/libexec/doutrace-deploy.py
```

`~doutrace-deploy/.ssh/authorized_keys` **只放一条带强制命令的记录**（公钥换成 CI 私钥对应的那把）：

```
command="/usr/local/libexec/doutrace-deploy.py",no-port-forwarding,no-agent-forwarding,no-pty,no-user-rc,no-X11-forwarding ssh-ed25519 AAAA... github-actions-deploy
```

因为 `command=` 生效，SSH 上传来的任何内容都只会变成 `$SSH_ORIGINAL_COMMAND` 字符串，不会交给 shell 执行。

### 部署协议（脚本唯一接受的输入）

| `SSH_ORIGINAL_COMMAND` | stdin | 行为 |
| --- | --- | --- |
| `deploy <40 位小写 sha>` | `tar.gz`（`dist/` 内容） | 校验并解包 → `releases/<sha>` → 原子切换 `current` → HTTPS 健康检查 |
| `rollback <40 位小写 sha>` | 无 | 仅当 `<sha>` 正是当前版本时切回 `previous`，并做健康检查 |

其余输入（`bash`、`ls`、带管道/空格的命令、非 40 位小写 hex 的 sha、超过 2 个参数）一律拒绝并返回非 0。

脚本内的安全边界：

- 压缩输入 ≤ 50 MiB，解包总量 ≤ 100 MiB，成员数 ≤ 10000（gzip 炸弹在此被截断）。
- 拒绝 `..`、越界绝对路径、反斜杠/控制字符、重复条目、文件与目录同名冲突。
- 只接受普通文件与目录：符号链接、硬链接、字符/块设备、FIFO 全部拒绝。
- 拒绝隐藏文件（`.env`、`.git/`…）、密钥与安装包后缀（`.pem .key .crt .env .map .exe .msi .dmg .pkg .apk .ipa .zip .7z .tar .gz .jar .so .dll .db …`）以及 `id_rsa`、`authorized_keys`、`known_hosts` 等敏感文件名；字体、图片、字体许可文本正常放行。
- `index.html` 与 `release.json` 必须存在且非空，`release.json` 里的 `sha` 必须等于本次部署的 `<sha>`。
- 先解包到 `staging-*` 临时目录，校验通过后 `rename` 到 `releases/<sha>`；`umask 022`，文件 0644、目录 0755（Nginx 可直接读）。
- `flock` 串行化部署与回滚，后来的会话排队等待，不会交叉覆盖。
- 切换 `current` 后用 `curl --noproxy '*' --resolve doutrace.top:443:127.0.0.1 https://doutrace.top/release.json` 校验（完整 TLS 证书校验，禁止重定向），失败自动恢复原 `current` 并报错。
- 全程不使用 `sudo`，不拼接 shell，也不自动删除任何历史版本。

### GitHub Actions 自动部署

workflow：`.github/workflows/deploy-tencent.yml`

- **触发**：push 到 `main`，或手动 `workflow_dispatch`。只有 `main` 允许生产部署，其他分支的构建会直接失败。
- **权限与并发**：`permissions: contents: read`；`concurrency: doutrace-production` 且 `cancel-in-progress: false`（串行，不取消进行中的部署）。
- **build job**：`npm ci` → `npm run check` → `python3 -m unittest discover -s tests` → `npm run build` → 生成 `dist/release.json`（`sha = GITHUB_SHA`）→ 扫描 `dist/` 拒绝私钥/env/安装包/符号链接 → 上传 artifact。
- **deploy job**：校验 secrets（缺失即失败，不会「跳过并显示成功」）→ `tar -C dist -czf` → `ssh ... "deploy ${{ github.sha }}" < release.tar.gz` → 外部验证 `https://doutrace.top/release.json` 的 `sha` 以及 `www` 的 301 跳转 → 验证失败时自动 `ssh ... "rollback ${{ github.sha }}"` 并让 job 失败。私钥只写到 `$RUNNER_TEMP`，`trap` 在步骤结束时 `rm -f`。

需要的 Secrets（**Settings → Secrets and variables → Actions**）：

| Secret | 说明 |
| --- | --- |
| `TENCENT_HOST` | 服务器公网 IP 或域名。 |
| `TENCENT_USER` | `doutrace-deploy`（强制命令账号，不是 `root`/`ubuntu`）。 |
| `TENCENT_PORT` | SSH 端口；留空按 `22` 处理，非法值直接失败。 |
| `TENCENT_SSH_KEY` | 部署私钥全文（Ed25519，对应 `authorized_keys` 里的公钥）。 |
| `TENCENT_KNOWN_HOSTS` | 服务器 host key 行，例如 `doutrace.top ssh-ed25519 AAAAC3Nza...`；端口非 22 时用 `[doutrace.top]:2222 ssh-ed25519 AAAAC3Nza...`。 |

`TENCENT_KNOWN_HOSTS` 必须在服务器本机取得（`cat /etc/ssh/ssh_host_ed25519_key.pub`，再在行首补上主机名），**不要**在 CI 里用 `ssh-keyscan` 临时生成：workflow 固定使用 `StrictHostKeyChecking=yes` + 该文件校验，临时信任等于放弃主机校验。

> 备案期间若还不想真正部署：先不要配置 secrets。此时 `main` 的 workflow 会在 build 阶段成功、deploy 阶段因为「缺 secret」而失败（这是刻意设计，不允许静默跳过）。

### 回滚

- **自动**：deploy job 的外部验证失败时，CI 会执行 `rollback ${{ github.sha }}`。服务器端只会在 `<sha>` 仍是当前版本时才回退到 `previous`，回退后还会再做一次健康检查；健康检查也失败则保持原状并报错。
- **手动**（本地执行，仍然是强制命令协议）：

  ```bash
  ssh -i ~/.ssh/doutrace_deploy -o StrictHostKeyChecking=yes -p 22 \
    doutrace-deploy@<host> "rollback <当前线上sha>"
  ```

  `rollback` 成功后 `previous` 会指向刚被撤下的版本，所以再执行一次 `rollback <上一个sha>` 可以切回来。
- **历史版本不会被自动清理**：`releases/` 下每个 sha 都保留，便于回滚与排障；需要清理时由运维用 root 手工执行，例如只保留最近 5 个：

  ```bash
  ls -1t /var/www/doutrace/releases | tail -n +6   # 先确认再删
  ```

### 本地验证部署脚本

```bash
python -m unittest discover -s tests -v          # 或 python3 -m unittest discover -s tests -v
```

覆盖：tar 安全（路径穿越、链接/设备、隐藏文件、敏感后缀、体积与成员数上限、伪装成 tar.gz 的垃圾数据）、协议白名单、`curl` 命令加固、健康检查 sha 比对、deploy→rollback 状态机与失败自动恢复、以及 workflow 契约（强制命令、无 `ssh-keyscan`、最小权限、串行部署、私钥清理）。

## 字体许可说明

- `public/fonts/DouTraceRound-*.woff2`：改自 Maple Mono CN v7.9（中文字符格收窄至 1.05），遵循 `public/fonts/OFL-DouTraceRound.txt`（SIL OFL 1.1）。
- `public/fonts/Sketchpop-BoldItalic.woff2`：遵循 `public/fonts/OFL-Sketchpop.txt`（SIL OFL 1.1）。
