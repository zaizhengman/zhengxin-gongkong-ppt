# 电气自动化星海 · 正心工控 V6.1.033 开源学习版

51 册、1367 页网页版电气自动化课件，覆盖第 0–5 关、第 7 关登峰选修。

## 在线访问

**在线地址：https://zaizhengman.github.io/zhengxin-gongkong-ppt/**

配套的「正心工控 · 电气自动化星海 学习站」（注册 / 测评 / 学习进度 / 管理后台，本地 V1）：
https://github.com/zaizhengman/zhengxin-learning-station

## 怎么打开

直接打开根目录 `index.html`。推荐 Chrome / Edge 桌面浏览器。

- 主入口：`A星图总览/index.html`（星空地图 + 8 颗行星 + 互动实验台）
- 第 0–5 关、第 7 关：各关的「合体版-总览-网页版（V6.1.033）」是总入口，里面能进每一册与每一页
- 第 7 关 7.1–7.99 也可从首页直接进入
- 搜索：星图顶部搜索框，或 `Ctrl+K` / `/`

## 目录

- `A星图总览/`：星图总览（WebGL 静态背景、行星、黄金螺旋、搜索、星海手记）
- `第0关/` … `第5关/`、`第7关/`：各关总览与单册网页
- `A序章-世界的真相/`：序章

## 说明

- 本仓库为静态站点，无需后端与数据库。
- 本版本为 2026-12-25 V6.1.033 课件内容；已回滚未采用的互动升级。
- 开源学习版：欢迎个人学习与转发；版权归正心工控所有，未经授权请勿用于商业售卖或二次分发。
- 学习咨询 / 共学营：微信 `m2230754951`（备注「开源课件」）。
- 配套学习站代码（MIT）：https://github.com/zaizhengman/zhengxin-learning-station

## 本地预览

```bash
python -m http.server 8000
# 打开 http://localhost:8000/
```

如果部署在 GitHub Pages：只需把本目录的内容推到仓库默认分支（main），在仓库 Settings → Pages 选择 `Deploy from a branch → main → / (root)` 即可。
