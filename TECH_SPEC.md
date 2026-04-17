# 企业论坛 Demo 技术实现文档

本文档详细记录论坛Demo的技术实现方案，供后续开发参考。

---

## 一、技术栈选择

### 1.1 技术栈清单

| 层级 | 技术 | 版本 | 选择原因 |
|------|------|------|----------|
| 前端框架 | Vue 3 | 3.x | 学习曲线平缓，中文生态好，组件化开发 |
| 构建工具 | Vite | 8.x | 快速启动，热更新，现代化构建 |
| 路由管理 | Vue Router | 4.x | 官方路由方案，支持路由守卫 |
| HTTP请求 | Axios | 1.x | Promise支持，拦截器机制，广泛使用 |
| 后端框架 | Express | 4.x | Node.js最流行的Web框架，简单易用 |
| 数据库 | SQLite (sql.js) | 1.x | 纯JavaScript实现，零配置，文件存储 |
| 运行环境 | Node.js | 24.x | 与前端语言统一（JavaScript），新手友好 |

### 1.2 为什么选择这套技术栈

**适合新手学习：**
- 前后端都用JavaScript，只需要学一门语言
- Vue文档清晰，中文教程丰富
- Express简单直观，代码结构清晰

**适合快速开发：**
- Vite开发服务器启动快（毫秒级）
- SQLite无需安装数据库软件
- 热更新实时预览效果

**适合商业扩展：**
- Vue被阿里、腾讯、字节等大厂使用
- 可轻松迁移到PostgreSQL/MySQL
- Node.js性能足够支撑中小型企业应用

---

## 二、前端实现

### 2.1 项目结构

```
frontend/
├── index.html              # 入口HTML
├── vite.config.js          # Vite配置（含API代理）
├── package.json            # 依赖管理
└── src/
    ├── main.js             # 应用入口
    ├── App.vue             # 根组件
    ├── router/
    │   └── index.js        # 路由配置 + 路由守卫
    ├── api/
    │   └── index.js        # Axios封装 + API接口
    ├── stores/
    │   └── user.js         # 用户状态管理（响应式）
    └── views/
        ├── Login.vue       # 登录页
        ├── Home.vue        # 首页（帖子列表）
        ├── PostDetail.vue  # 帖子详情页
        ├── NewPost.vue     # 发帖页
        └── Categories.vue  # 版块管理页（管理员）
```

### 2.2 核心技术点

#### 2.2.1 Vue 3 Composition API

使用 `<script setup>` 语法，更简洁的组件写法：

```vue
<script setup>
import { ref, onMounted, computed } from 'vue';

// 响应式数据
const posts = ref([]);
const loading = ref(true);

// 计算属性
const user = computed(() => userStore.state.user);

// 生命周期
onMounted(async () => {
  await loadPosts();
});

// 方法
const loadPosts = async () => {
  loading.value = true;
  const res = await postApi.getList();
  posts.value = res.data.posts;
  loading.value = false;
};
</script>
```

#### 2.2.2 Vue Router 路由守卫

实现登录验证和权限控制：

```javascript
router.beforeEach((to, from, next) => {
  userStore.loadUser();

  // 需要登录的页面
  if (to.meta.requiresAuth && !userStore.state.isLoggedIn) {
    next('/login');
  }
  // 需要管理员权限的页面
  else if (to.meta.requiresAdmin && !userStore.isAdmin()) {
    next('/');
  }
  else {
    next();
  }
});
```

#### 2.2.3 Axios 拦截器

自动携带用户认证信息：

```javascript
const api = axios.create({
  baseURL: 'http://localhost:3001/api',
  headers: { 'x-user-id': getUserId() }
});

// 每次请求前更新header（保证登录后立即生效）
api.interceptors.request.use(config => {
  config.headers['x-user-id'] = getUserId();
  return config;
});
```

#### 2.2.4 Vite 开发服务器代理

解决开发环境跨域问题：

```javascript
// vite.config.js
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true
      }
    }
  }
});
```

#### 2.2.5 状态管理（简易版）

使用 Vue 3 的 `reactive` 实现简单的状态管理，无需引入 Vuex/Pinia：

```javascript
const state = reactive({
  user: null,
  isLoggedIn: false
});

export const userStore = {
  state,
  setUser(user) {
    state.user = user;
    state.isLoggedIn = true;
    localStorage.setItem('userId', user.id);
  },
  clearUser() {
    state.user = null;
    state.isLoggedIn = false;
    localStorage.removeItem('userId');
  }
};
```

---

## 三、后端实现

### 3.1 项目结构

```
backend/
├── package.json            # 依赖管理
├── data/
│   └── forum.db            # SQLite数据库文件
└── src/
    ├── index.js            # 服务入口 + 路由注册
    ├── database.js         # 数据库初始化 + 查询封装
    └── routes/
        ├── auth.js         # 认证接口
        ├── categories.js   # 版块接口
        ├── posts.js        # 帖子接口
        ├── comments.js     # 评论接口
        └── likes.js        # 点赞接口
```

### 3.2 核心技术点

#### 3.2.1 Express 路由分层

按功能模块拆分路由，便于维护：

```javascript
// index.js
const express = require('express');
const app = express();

app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/likes', likeRoutes);
```

#### 3.2.2 sql.js 数据库操作

sql.js 是 SQLite 的纯 JavaScript 实现，无需编译：

```javascript
const initSqlJs = require('sql.js');
const fs = require('fs');

// 初始化数据库
async function initDatabase() {
  const SQL = await initSqlJs();

  // 加载已有数据库或创建新的
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  // 创建表
  db.run(`CREATE TABLE IF NOT EXISTS users (...)`);
}

// 查询封装
function get(sql, params) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  if (stmt.step()) {
    return stmt.getAsObject();
  }
  return null;
}

function all(sql, params) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const results = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  return results;
}
```

#### 3.2.3 中间件模式

通过 HTTP Header 传递用户身份（简化认证）：

```javascript
// 前端每次请求携带 x-user-id
// 后端从 header 获取并验证
router.post('/', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }
  // ...
});
```

#### 3.2.4 权限控制

基于角色的权限检查：

```javascript
router.delete('/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);
  const post = db.get('SELECT author_id FROM posts WHERE id = ?', [req.params.id]);

  // 只有管理员或作者本人可删除
  if (!user || (user.role !== 'admin' && post.author_id !== parseInt(userId))) {
    return res.status(403).json({ error: '无权限删除' });
  }

  db.run('DELETE FROM posts WHERE id = ?', [req.params.id]);
  res.json({ success: true });
});
```

---

## 四、数据库设计

### 4.1 表结构

#### 用户表 (users)

```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,      -- 登录用户名
  nickname TEXT NOT NULL,              -- 显示昵称
  avatar TEXT DEFAULT '/default-avatar.png',
  role TEXT DEFAULT 'user',            -- 角色：admin/user
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### 版块表 (categories)

```sql
CREATE TABLE categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,                  -- 版块名称
  description TEXT,                    -- 版块描述
  sort_order INTEGER DEFAULT 0,        -- 排序顺序
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### 帖子表 (posts)

```sql
CREATE TABLE posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,                 -- 帖子标题
  content TEXT NOT NULL,               -- 帖子内容
  category_id INTEGER NOT NULL,        -- 所属版块
  author_id INTEGER NOT NULL,          -- 作者ID
  view_count INTEGER DEFAULT 0,        -- 浏览次数
  is_top INTEGER DEFAULT 0,            -- 是否置顶
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id),
  FOREIGN KEY (author_id) REFERENCES users(id)
);
```

#### 评论表 (comments)

```sql
CREATE TABLE comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER NOT NULL,            -- 所属帖子
  content TEXT NOT NULL,               -- 评论内容
  author_id INTEGER NOT NULL,          -- 评论者ID
  parent_id INTEGER DEFAULT NULL,      -- 父评论ID（支持嵌套）
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (post_id) REFERENCES posts(id),
  FOREIGN KEY (author_id) REFERENCES users(id)
);
```

#### 点赞表 (likes)

```sql
CREATE TABLE likes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  target_type TEXT NOT NULL,           -- 'post' 或 'comment'
  target_id INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  UNIQUE(user_id, target_type, target_id)  -- 每人只能点赞一次
);
```

### 4.2 默认数据

```javascript
// 默认用户
const users = [
  { username: 'admin', nickname: '管理员', role: 'admin' },
  { username: 'zhangsan', nickname: '张三', role: 'user' },
  { username: 'lisi', nickname: '李四', role: 'user' },
  { username: 'wangwu', nickname: '王五', role: 'user' }
];

// 默认版块
const categories = [
  { name: '公告通知', description: '公司公告发布', sort_order: 0 },
  { name: '工作交流', description: '工作相关的话题讨论', sort_order: 1 },
  { name: '生活分享', description: '日常生活分享', sort_order: 2 },
  { name: '技术讨论', description: '技术问题交流', sort_order: 3 }
];
```

---

## 五、API接口设计

### 5.1 认证接口

| 方法 | 路径 | 说明 | 参数 |
|------|------|------|------|
| POST | /api/auth/login | 登录 | `{ username }` |
| GET | /api/auth/users | 获取用户列表 | - |
| GET | /api/auth/me | 获取当前用户 | Header: `x-user-id` |

### 5.2 版块接口

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | /api/categories | 版块列表 | 所有人 |
| GET | /api/categories/:id | 版块详情 | 所有人 |
| POST | /api/categories | 创建版块 | 管理员 |
| PUT | /api/categories/:id | 更新版块 | 管理员 |
| DELETE | /api/categories/:id | 删除版块 | 管理员 |

### 5.3 帖子接口

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | /api/posts | 帖子列表（支持分页、筛选） | 所有人 |
| GET | /api/posts/:id | 帖子详情（自动增加浏览数） | 所有人 |
| POST | /api/posts | 发帖 | 登录用户 |
| PUT | /api/posts/:id | 编辑帖子 | 作者或管理员 |
| DELETE | /api/posts/:id | 删除帖子 | 作者或管理员 |

**查询参数：**
- `category_id` - 按版块筛选
- `page` - 页码（默认1）
- `limit` - 每页数量（默认10）

### 5.4 评论接口

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | /api/comments/post/:postId | 获取帖子评论 | 所有人 |
| POST | /api/comments | 发表评论 | 登录用户 |
| DELETE | /api/comments/:id | 删除评论 | 作者或管理员 |

### 5.5 点赞接口

| 方法 | 路径 | 说明 | 参数 |
|------|------|------|------|
| POST | /api/likes | 点赞 | `{ target_type, target_id }` |
| DELETE | /api/likes | 取消点赞 | `{ target_type, target_id }` |
| GET | /api/likes/check | 检查点赞状态 | `?target_type=&target_id=` |

---

## 六、功能实现细节

### 6.1 模拟登录

**实现思路：**
- 前端展示预设用户列表，点击即可登录
- 也支持输入新用户名，自动创建用户
- 登录成功后将用户信息存入 localStorage
- 后续请求通过 Header 携带用户ID

**代码示例：**
```javascript
// 后端 - 登录接口
router.post('/login', (req, res) => {
  const { username } = req.body;
  const user = db.get('SELECT * FROM users WHERE username = ?', [username]);

  if (user) {
    res.json({ success: true, user });
  } else {
    // 自动创建新用户
    const result = db.run('INSERT INTO users (username, nickname) VALUES (?, ?)', [username, username]);
    const newUser = db.get('SELECT * FROM users WHERE id = ?', [result.lastInsertRowid]);
    res.json({ success: true, user: newUser });
  }
});
```

### 6.2 版块筛选

**实现思路：**
- 前端维护当前选中版块的状态
- 切换版块时重新请求帖子列表
- 使用 SQL WHERE 子句筛选

**代码示例：**
```javascript
// 后端 - 带筛选的帖子查询
router.get('/', (req, res) => {
  const { category_id, page, limit } = req.query;

  let sql = `SELECT * FROM posts`;
  const params = [];

  if (category_id) {
    sql += ' WHERE category_id = ?';
    params.push(category_id);
  }

  sql += ' ORDER BY is_top DESC, created_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  const posts = db.all(sql, params);
  res.json({ posts });
});
```

### 6.3 点赞功能

**实现思路：**
- 使用独立表记录点赞关系
- UNIQUE约束防止重复点赞
- target_type 区分帖子/评论

**代码示例：**
```javascript
// 点赞表设计
CREATE TABLE likes (
  user_id INTEGER,
  target_type TEXT,      -- 'post' 或 'comment'
  target_id INTEGER,
  UNIQUE(user_id, target_type, target_id)  -- 唯一约束
);

// 点赞
router.post('/', (req, res) => {
  const { target_type, target_id } = req.body;

  // 检查是否已点赞
  const existing = db.get(`SELECT * FROM likes WHERE ...`);
  if (existing) return res.status(400).json({ error: '已点赞' });

  db.run(`INSERT INTO likes ...`);
  res.json({ success: true });
});
```

### 6.4 权限控制

**实现思路：**
- 用户表有 role 字段区分角色
- 每个接口检查用户身份和权限
- 编辑/删除操作需验证作者或管理员

**权限级别：**
| 操作 | 所有人 | 登录用户 | 作者 | 管理员 |
|------|--------|----------|------|--------|
| 查看帖子/评论 | ✅ | ✅ | ✅ | ✅ |
| 发帖/评论 | ❌ | ✅ | ✅ | ✅ |
| 编辑自己的内容 | ❌ | ❌ | ✅ | ✅ |
| 编辑他人内容 | ❌ | ❌ | ❌ | ✅ |
| 删除他人内容 | ❌ | ❌ | ❌ | ✅ |
| 版块管理 | ❌ | ❌ | ❌ | ✅ |

---

## 七、后续迭代方向

### 7.1 论坛模块增强

| 功能 | 技术方案 |
|------|----------|
| 匿名发帖 | 帖子表增加 `is_anonymous` 字段，展示时隐藏作者 |
| 帖子加精 | 帖子表增加 `is_featured` 字段，列表特殊展示 |
| 禁言功能 | 用户表增加 `is_banned` 字段，发帖前检查 |
| 舆情监控 | 定时统计帖子热度，超过阈值触发通知 |
| 图文推送 | 集成企业微信消息推送API |

### 7.2 新模块开发

| 模块 | 核心功能 | 技术要点 |
|------|----------|----------|
| 文档/知识库 | 文档编辑、分类管理、权限控制 | 富文本编辑器、Markdown支持 |
| 投票 | 创建投票、参与投票、数据导出 | 多种题型、统计图表 |
| 活动 | 活动创建、报名、签到 | 二维码生成、地理位置 |
| 课堂 | 课程管理、在线学习、学习统计 | 视频播放、进度跟踪 |

### 7.3 企业微信接入

**接入流程：**
1. 注册企业微信应用
2. 配置应用主页URL
3. 实现 OAuth2.0 授权登录
4. 使用企业微信API推送消息

**关键API：**
- 获取用户身份：`GET /cgi-bin/user/getuserinfo`
- 发送消息：`POST /cgi-bin/message/send`

---

## 八、启动命令

```bash
# 启动后端
cd backend
npm install
npm start
# 运行在 http://localhost:3001

# 启动前端
cd frontend
npm install
npm run dev
# 运行在 http://localhost:5173

# 生产构建
npm run build
# 输出到 dist/ 目录
```

---

## 九、文件清单

| 文件路径 | 说明 |
|----------|------|
| `backend/package.json` | 后端依赖配置 |
| `backend/src/index.js` | 后端服务入口 |
| `backend/src/database.js` | 数据库操作封装 |
| `backend/src/routes/*.js` | API路由模块 |
| `frontend/package.json` | 前端依赖配置 |
| `frontend/vite.config.js` | Vite构建配置 |
| `frontend/src/main.js` | 前端应用入口 |
| `frontend/src/router/index.js` | 路由配置 |
| `frontend/src/api/index.js` | API接口封装 |
| `frontend/src/stores/user.js` | 用户状态管理 |
| `frontend/src/views/*.vue` | 页面组件 |
| `README.md` | 项目说明 |
| `TECH_SPEC.md` | 本技术文档 |

---

文档版本：v1.0
更新日期：2026-04-17
作者：Claude Code 辅助生成