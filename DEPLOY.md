# 公网部署指南 —— 让任何人都能访问本草元境

当前平台是**纯静态站点**（HTML + CSS + JS + 图片/视频），无需服务器即可托管到公网，
任何人有链接即可访问（不要求同一网络）。以下按推荐顺序给出三种方案：

## 方案 A：GitHub Pages（免费 · 长期 · 推荐）

1. 注册/登录 [github.com](https://github.com)，点右上角「+」→ New repository，仓库名如 `bencao-yuanjing`，Public 公开
2. 把本项目整个目录上传到该仓库（网页版可直接拖拽上传，或用 git 命令行）
3. 仓库页 → Settings → Pages → Source 选 `Deploy from a branch` → 分支 `main`、目录 `/ (root)` → Save
4. 等待 1~2 分钟，访问 `https://<你的用户名>.github.io/bencao-yuanjing/` —— 任何人都能打开

说明：
- 优点：免费、永久、自带 HTTPS
- 注意：国内访问 GitHub Pages 速度一般；正式比赛/路演建议配国内节点（见方案 C）
- 若想用自己的域名，在 Pages 设置里绑定 Custom domain 即可

## 方案 B：Netlify Drop（免命令行，最快出链接）

1. 打开 [app.netlify.com/drop](https://app.netlify.com/drop)（用邮箱/GitHub 免费注册）
2. 把 `bencao-yuanjing` 整个文件夹**直接拖进网页**
3. 几秒后获得 `https://xxx.netlify.app` 公网链接，永久有效

## 方案 C：国内云厂商静态托管（国内访问快，需实名）

- **腾讯云 COS** / **阿里云 OSS**：创建存储桶 → 开启「静态网站托管」→ 上传本目录 → 获得公网域名。
  需实名认证；绑定自有域名则需域名备案。
- **Gitee Pages**：国内代码托管，需实名，服务策略时有调整，注册后如可开通也可用。

## 方案 D：临时公网隧道（本机演示，电脑需保持开机）

无需任何账号，但链接随机且**电脑关机即失效**：

- cloudflared（推荐）：
  ```
  cloudflared tunnel --url http://localhost:8321
  ```
  输出一个 `https://xxx.trycloudflare.com` 临时链接，发给任何人即可访问
- ngrok：
  ```
  ngrok http 8321
  ```

## 后续正式版说明

当平台接入 AI 大模型 API、数据库、内容审核等后端能力时，需迁移到
云服务器 + 域名备案的正式架构；一期 MVP 演示用静态托管完全够用。
