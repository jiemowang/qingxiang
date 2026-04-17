# 企业论坛 Demo - 腾讯乐享复刻项目

基于腾讯乐享论坛功能的简化版Demo，用于学习和后续扩展。

## 技术栈

- **前端**: Vue 3 + Vite + Vue Router
- **后端**: Node.js + Express
- **数据库**: SQLite (sql.js - 纯JS实现)

## 功能清单

### 已实现
- 模拟登录（选择用户登录）
- 版块管理（创建/编辑/删除，管理员功能）
- 发帖（标题+正文+选择版块）
- 帖子列表（按版块筛选、分页）
- 帖子详情（浏览、点赞）
- 评论回复
- 点赞功能（帖子、评论）
- 帖子置顶（管理员）

### 待实现
- 匿名发帖
- 帖子加精
- 禁言功能
- 舆情监控
- 企业微信接入

## 快速启动

### 1. 启动后端
```bash
cd backend
npm install
npm start
```
后端运行在 http://localhost:3001

### 2. 启动前端
```bash
cd frontend
npm install
npm run dev
```
前端运行在 http://localhost:5173

### 3. 访问应用
打开浏览器访问 http://localhost:5173

## 默认用户

| 用户名 | 昵称 | 角色 |
|--------|------|------|
| admin | 管理员 | 管理员 |
| zhangsan | 张三 | 普通用户 |
| lisi | 李四 | 普通用户 |
| wangwu | 王五 | 普通用户 |

管理员可以使用版块管理功能。

## API 接口

### 认证
- `POST /api/auth/login` - 登录
- `GET /api/auth/users` - 获取用户列表
- `GET /api/auth/me` - 获取当前用户

### 版块
- `GET /api/categories` - 获取版块列表
- `POST /api/categories` - 创建版块（管理员）
- `PUT /api/categories/:id` - 更新版块（管理员）
- `DELETE /api/categories/:id` - 删除版块（管理员）

### 帖子
- `GET /api/posts` - 帖子列表
- `GET /api/posts/:id` - 帖子详情
- `POST /api/posts` - 创建帖子
- `PUT /api/posts/:id` - 更新帖子
- `DELETE /api/posts/:id` - 删除帖子

### 评论
- `GET /api/comments/post/:postId` - 获取评论
- `POST /api/comments` - 创建评论
- `DELETE /api/comments/:id` - 删除评论

### 点赞
- `POST /api/likes` - 点赞
- `DELETE /api/likes` - 取消点赞
- `GET /api/likes/check` - 检查点赞状态

## 项目结构

```
lexiang/
├── frontend/          # Vue 3 前端
│   ├── src/
│   │   ├── views/     # 页面组件
│   │   ├── router/    # 路由配置
│   │   ├── api/       # API服务
│   │   └── stores/    # 状态管理
│   └── package.json
│
├── backend/           # Node.js 后端
│   ├── src/
│   │   ├── routes/    # API路由
│   │   ├── database.js # 数据库
│   │   └── index.js   # 入口
│   ├── data/          # 数据存储
│   └── package.json
│
├── requirement/       # 原始需求文档
└── README.md
```

## 后续迭代计划

1. 完善论坛高级功能（匿名、加精、禁言）
2. 实现文档/知识库模块
3. 实现投票模块
4. 实现活动模块
5. 接入企业微信认证
6. 部署上线

---

作者：Claude Code 辅助开发
日期：2026-04-16