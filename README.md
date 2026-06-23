# 林川集 — 个人博客

> 古代文人风采的个人文字记录博客

## 项目简介

林川集是一个静态博客网站，以古代文人风采为设计风格，支持 Markdown 文章渲染、标签分类、明暗主题切换。纯前端实现，无需后端服务器，可免费部署到多种平台。

## 功能特性

- 文章列表与详情页
- Markdown 渲染（支持标题、引用、代码、列表、表格等）
- 标签分类筛选
- 关于页面
- **管理后台**（登录后可视化管理文章、标签，无需手动编辑代码）
- 明暗主题切换（自动记忆偏好）
- 响应式设计（手机/平板/桌面）
- 古代文人风采视觉风格（宣纸纹理、墨色排版、印章装饰、首字下沉）

## 目录结构

```
Wayne/
├── index.html          # 首页（文章列表）
├── post.html           # 文章详情页
├── about.html          # 关于页面
├── admin.html          # 管理后台（登录 + 文章管理）
├── css/
│   ├── style.css       # 主站样式
│   └── admin.css       # 后台样式
├── js/
│   ├── config.js       # 预设文章配置
│   ├── app.js          # 主站交互逻辑
│   └── admin.js        # 后台管理逻辑
├── posts/              # Markdown 文章目录
│   ├── about.md
│   ├── shan-zhong-qing-chen.md
│   └── ...
└── README.md           # 本文件
```

## 本地运行

用浏览器直接打开 `index.html` 即可预览。但由于文章通过 `fetch` 加载 Markdown 文件，需要启动本地服务器：

```bash
# 方法一：Python（推荐）
python3 -m http.server 8080

# 方法二：Node.js
npx serve

# 方法三：PHP
php -S localhost:8080
```

然后访问 `http://localhost:8080`

## 如何添加新文章

### 方法一：使用管理后台（推荐 — 无需编辑代码）

1. 访问 `admin.html`（如 `http://localhost:8080/admin.html`）
2. 输入管理密码（默认密码：`linchuan`）
3. 点击「新建文章」
4. 填写标题、日期、标签、摘要，在编辑器中输入 Markdown 正文
5. 点击「保存」即可

后台创建的文章保存在浏览器 localStorage 中，主站会自动合并显示。

### 方法二：手动添加（适合高级用户）

1. 在 `posts/` 目录下创建新的 `.md` 文件，例如 `my-new-post.md`
2. 打开 `js/config.js`，在 `POSTS` 数组中添加条目：

```javascript
{
  id: "my-new-post",           // 唯一ID，与文件名一致
  title: "新文章标题",
  date: "2025-06-20",           // 日期
  tags: ["随笔", "生活"],        // 标签
  excerpt: "文章摘要文字……",
  file: "posts/my-new-post.md"  // 文件路径
}
```

3. 保存后刷新页面即可看到新文章

### 管理后台功能

| 功能 | 说明 |
|------|------|
| 登录验证 | 密码保护，会话级登录状态 |
| 新建文章 | 可视化编辑器，左侧 Markdown 输入 + 右侧实时预览 |
| 编辑文章 | 可编辑预设文章和后台创建的文章 |
| 删除文章 | 仅可删除后台创建的文章 |
| 标签管理 | 输入标签 + 已有标签快捷选择 |
| 搜索文章 | 按标题/摘要搜索 |
| 导出数据 | 一键导出所有后台文章为 JSON 备份文件 |
| 导入数据 | 从 JSON 备份文件恢复文章 |
| 主题切换 | 与主站同步的明暗主题 |

> ⚠️ **重要提示**：后台创建的文章存储在浏览器 localStorage 中。更换浏览器或清除浏览数据会丢失。请定期使用「导出」功能备份。

---

## 免费部署方案（三选一）

以下三种方案均免费、均可获得公开网址、均支持本地推送同步。

### 方案一：GitHub Pages（推荐 — 最稳定的免费方案）

**优点**：完全免费、无流量限制、与 Git 完美集成、不会轻易关停

**步骤**：

1. 注册 GitHub 账号（https://github.com）
2. 创建新仓库（New Repository），命名为 `linchuan-blog`（或任意名）
3. 将本地代码推送到 GitHub：

```bash
cd /你的项目路径/Wayne

# 初始化 Git
git init
git add .
git commit -m "初始化林川集博客"

# 关联远程仓库（替换为你的仓库地址）
git remote add origin https://github.com/你的用户名/linchuan-blog.git
git branch -M main
git push -u origin main
```

4. 进入仓库 **Settings → Pages**
5. **Source** 选择 `Deploy from a branch`
6. **Branch** 选择 `main`，文件夹选 `/ (root)`
7. 点击 **Save**

约 1-2 分钟后，你的博客将上线：

```
https://你的用户名.github.io/linchuan-blog/
```

**更新文章**：本地修改后执行：
```bash
git add .
git commit -m "新增文章：xxx"
git push
```
GitHub Pages 会自动更新。

---

### 方案二：Netlify（最简单 — 拖拽即部署）

**优点**：拖拽上传即部署、自动 HTTPS、支持表单等额外功能

**步骤**：

1. 访问 https://app.netlify.com 注册（可用 GitHub 账号登录）
2. 进入 **Sites** 页面
3. 方式一（拖拽）：直接将整个项目文件夹拖到页面上
4. 方式二（关联 Git）：点击 "Add new site → Import an existing project"，选择 GitHub 仓库

部署完成后获得网址：
```
https://随机名称.netlify.app
```
可在设置中自定义域名前缀。

**更新文章**：
- 拖拽方式：重新拖拽上传即可
- Git 方式：push 代码后自动重新部署

---

### 方案三：Vercel（速度快 — 全球 CDN）

**优点**：全球 CDN 加速、自动 HTTPS、部署速度极快

**步骤**：

1. 访问 https://vercel.com 注册（可用 GitHub 账号登录）
2. 点击 "Add New → Project"
3. 选择你的 GitHub 仓库
4. Framework Preset 选 "Other"，其余默认
5. 点击 **Deploy**

部署完成后获得网址：
```
https://linchuan-blog.你的用户名.vercel.app
```

**更新文章**：push 代码后自动重新部署。

---

## 本地备份方案（重要！）

为了防止部署平台关停导致数据丢失，务必做好本地备份。推荐以下方案：

### 方案 A：Git 多远程备份（推荐）

将代码同时推送到 GitHub + Gitee（码云），双保险：

```bash
# 添加 Gitee 作为第二个远程仓库
git remote add backup https://gitee.com/你的用户名/linchuan-blog.git

# 每次推送时同时推送到两个仓库
git push origin main        # 推送到 GitHub（同时更新 Pages）
git push backup main        # 推送到 Gitee（纯备份）
```

Gitee 注册地址：https://gitee.com （国内访问速度快）

### 方案 B：本地文件夹备份

定期将整个项目文件夹复制到其他位置：

```bash
# 每周备份到外部硬盘或其他目录
cp -r /你的项目路径/Wayne /备份路径/Wayne-backup-$(date +%Y%m%d)
```

### 方案 C：GitHub 仓库本身就是备份

使用 GitHub Pages 部署时，你的 GitHub 仓库就是完整的代码备份。即使 GitHub Pages 服务关停，仓库中的代码仍然存在，可以随时迁移到其他平台。

## 本地 ↔ 服务器同步工作流

推荐的工作流程：

```
本地修改文章 → git commit → git push → 服务器自动更新
                                        ↓
                              网站自动重新部署
```

**日常操作只需三步**：

```bash
# 1. 修改文章（编辑 posts/ 下的 md 文件和 js/config.js）

# 2. 提交
git add .
git commit -m "新增/修改文章"

# 3. 推送（服务器自动更新）
git push
```

## 迁移指南

如果某个平台关停，迁移非常简单：

1. 代码在本地和 Git 仓库中都有完整备份
2. 在新平台创建项目，导入 Git 仓库
3. 几分钟内即可重新上线

**核心原则**：Git 仓库是你的"真实来源"，部署平台只是"展示窗口"。窗口可以换，源头不能丢。

## 技术说明

- **Markdown 渲染**：使用 [marked.js](https://marked.js.org/) CDN 加载
- **字体**：Google Fonts（马善政楷书、Noto Serif SC、ZCOOL XiaoWei）
- **无构建步骤**：纯静态文件，无需 npm install 或 build
- **无数据库**：预设文章信息存储在 `js/config.js` 中，后台创建的文章存储在浏览器 localStorage
- **管理后台**：纯前端实现，密码验证基于客户端（适合个人博客，非高安全场景）

## 自定义

- 修改品牌名：编辑 HTML 文件中的 `brand-name` 和 `brand-seal`
- 修改配色：编辑 `css/style.css` 顶部的 CSS 变量
- 修改关于页面：编辑 `posts/about.md`

## License

个人使用，保留所有权利。
