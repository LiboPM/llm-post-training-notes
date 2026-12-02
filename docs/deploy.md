# 部署指南（Deployment Guide）

本项目构建输出为纯静态单页应用（SPA），产物位于 `dist/`，没有任何服务端运行时依赖，也不依赖任何海外 CDN。

---

## 1. Vercel 一键部署（推荐）

仓库根目录已内置标准 [`vercel.json`](../vercel.json)，确保直接访问 `/chapter/rl-algorithms` 或 `/labs` 等深层路径时自动 fallback 到 `index.html`。

### 通过 Vercel CLI 或 Git 导入：
- **Framework Preset**: `Vite`（Vercel 自动识别）
- **Build Command**: `pnpm build`（或 `npm run build`）
- **Output Directory**: `dist`
- **Install Command**: `pnpm install`（或默认）

全部采用 Vercel 默认构建设置即可直接上线。

---

## 2. 中国大陆无 VPN 自托管（Nginx / 内网静态服务）

如需部署到企业内网服务器、华为云 OBS / 静态托管或普通 ECS Nginx 上（供内部团队学习与演示）：

```bash
# 本地或 CI 执行构建
pnpm install --frozen-lockfile
pnpm build
```

将生成的 `dist/` 目录整体拷贝到服务器（例如 `/var/www/llm-post-training`），Nginx 配置如下：

```nginx
server {
    listen 80;
    server_name your-domain.example.com;
    root /var/www/llm-post-training;
    index index.html;

    # 支持前端 History 路由直接刷新
    location / {
        try_files $uri $uri/ /index.html;
    }

    # 静态字体与 JS/CSS 强缓存
    location /assets/ {
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

---

## 3. 验证离线可用性

构建完成后，可通过以下命令确认 `dist/` 不包含任何外链脚本或 Google Fonts 请求：

```bash
rg -n "fonts\.googleapis|fonts\.gstatic|cdn\.jsdelivr|unpkg\.com|cdnjs\." dist/
```

命令无任何输出即表示全站资源均已本地打包就绪。
