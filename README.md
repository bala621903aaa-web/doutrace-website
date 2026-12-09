# 抖忆 DouTrace 官网（`doutrace.top`）

抖忆（DouTrace）桌面端官方产品介绍站，完整沿用桌面端「暖纸 · Plop 手绘」视觉体系、自有字体「抖忆圆体」（改自 Maple Mono CN）与 Sketchpop（均遵循 SIL OFL 1.1），以及品牌小人「汉堡」与「嘟嘟」。

- 客户端开源仓库：<https://github.com/bala621903aaa-web/Doutrace>
- 线上规划域名：`https://doutrace.top`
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

## 阶段 2：备案通过后（迁移至腾讯云服务器）

1. **填入真实备案号**：编辑 `src/site.config.ts`，填写 `icpNumber`（以及办理完公安联网备案后的 `mpsNumber` / `mpsCode`），提交推送即可自动渲染页脚备案链接。
2. **服务器与安全组**：
   - 在腾讯云控制台安全组放行入站端口 `80` 和 `443`。
   - 静态目录默认 `/var/www/doutrace`。
   - 选一套 Web 服务配置放到服务器：
     - 推荐 **Caddy**：参考 `deploy/Caddyfile`（自动申请与续期 HTTPS 证书）。
     - 或 **Nginx**：参考 `deploy/nginx.conf`（配合腾讯云免费 DV SSL 证书）。
3. **域名解析（腾讯云 DNSPod）**：
   - 添加 `@` 与 `www` 两条 **A 记录**，均指向腾讯云服务器公网 IP。
4. **开启 GitHub Actions 自动同步（一次性配置）**：
   在仓库 **Settings → Secrets and variables → Actions** 新增以下 Secrets，之后每次推送 `main` 即自动构建并同步到腾讯云服务器：
   - `TENCENT_HOST`：服务器公网 IP
   - `TENCENT_USER`：部署登录用户名（如 `ubuntu`）
   - `TENCENT_SSH_KEY`：专用部署 SSH 私钥（对应公钥放入服务器 `~/.ssh/authorized_keys`）
   - `TENCENT_PORT`（可选，默认 `22`）
   - `TENCENT_REMOTE_DIR`（可选，默认 `/var/www/doutrace`）

## 字体许可说明

- `public/fonts/DouTraceRound-*.woff2`：改自 Maple Mono CN v7.9（中文字符格收窄至 1.05），遵循 `public/fonts/OFL-DouTraceRound.txt`（SIL OFL 1.1）。
- `public/fonts/Sketchpop-BoldItalic.woff2`：遵循 `public/fonts/OFL-Sketchpop.txt`（SIL OFL 1.1）。
