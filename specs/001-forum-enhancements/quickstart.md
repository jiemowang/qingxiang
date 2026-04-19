# Quickstart: 论坛模块完善与增强

**Feature**: 001-forum-enhancements
**Date**: 2026-04-18

---

## 快速开发指南

### 前置条件

1. 项目已运行 `npm install` (backend 和 frontend)
2. 数据库已有 posts, comments, users 等基础表
3. 端口配置: backend:3000, frontend:5173

---

## 新增依赖

### Backend

```bash
cd backend
npm install multer uuid
```

### Frontend

```bash
cd frontend
npm install @tiptap/vue-3 @tiptap/starter-kit @tiptap/extension-image @tiptap/extension-link @tiptap/extension-code-block-lowlight lowlight
```

---

## 开发顺序

### Phase 1: 核心模块 (Week 1)

#### 1.1 通知系统

**后端**:
```text
backend/src/routes/notifications.js      # API 路由
backend/src/utils/notification-helper.js  # 通知生成工具
```

**前端**:
```text
frontend/src/views/Notifications.vue     # 完善通知页面
frontend/src/api/notifications.js        # API 服务
frontend/src/stores/notifications.js     # 状态管理
```

**数据库**:
```sql
CREATE TABLE notifications (...);  # 见 data-model.md
```

---

#### 1.2 舆情监控

**后端**:
```text
backend/src/routes/sentiment.js           # API 路由
backend/src/utils/sentiment.js            # 舆情检测工具
```

**前端**:
```text
frontend/src/views/Sentiment.vue          # 舆情监控页面
frontend/src/api/sentiment.js             # API 服务
```

**数据库**:
```sql
CREATE TABLE sentiment_keywords (...);
CREATE TABLE sentiment_posts (...);
```

---

### Phase 2: 重要模块 (Week 2-3)

#### 2.1 图片上传

**后端**:
```text
backend/src/routes/attachments.js         # 文件上传 API
backend/src/middleware/upload.js          # Multer 中间件
backend/uploads/                          # 文件存储目录
```

**前端**:
```text
frontend/src/components/ImageUploader.vue # 图片上传组件
frontend/src/components/ImageLightbox.vue # 图片预览组件
frontend/src/api/attachments.js           # API 服务
```

---

#### 2.2 富文本编辑器

**前端**:
```text
frontend/src/components/RichTextEditor.vue # TipTap 编辑器
frontend/src/views/NewPost.vue             # 集成编辑器
frontend/src/views/EditPost.vue            # 集成编辑器
```

---

#### 2.3 帖子举报

**后端**:
```text
backend/src/routes/reports.js              # 举报 API
```

**前端**:
```text
frontend/src/views/Reports.vue             # 举报管理页面
frontend/src/components/ReportButton.vue   # 举报按钮
frontend/src/api/reports.js                # API 服务
```

---

#### 2.4 积分系统

**后端**:
```text
backend/src/routes/points.js               # 积分 API
backend/src/utils/points.js                # 积分计算工具
```

**前端**:
```text
frontend/src/views/Points.vue              # 积分中心页面
frontend/src/components/PointsBadge.vue    # 积分徽章
frontend/src/api/points.js                 # API 服务
frontend/src/stores/points.js              # 状态管理
```

---

### Phase 3: 增值模块 (Week 4)

#### 3.1 统计看板

**后端**:
```text
backend/src/routes/stats.js                # 统计 API
```

**前端**:
```text
frontend/src/views/Stats.vue               # 统计看板页面
frontend/src/api/stats.js                  # API 服务
```

---

## 关键代码片段

### 通知生成 (notification-helper.js)

```javascript
export async function createMentionNotification(db, mentionedUserIds, postId, senderId, content) {
  for (const userId of mentionedUserIds) {
    if (userId !== senderId) {
      await db.run(`
        INSERT INTO notifications (user_id, type, title, content, related_type, related_id, sender_id)
        VALUES (?, 'mention', ?, ?, 'post', ?, ?)
      `, [userId, `用户在帖子中提及了你`, content, postId, senderId]);
    }
  }
}
```

### 舆情检测 (sentiment.js)

```javascript
export async function detectSentiment(db, content) {
  const keywords = await db.all(`SELECT * FROM sentiment_keywords WHERE is_enabled = 1 AND deleted_at IS NULL`);
  const matches = [];
  for (const kw of keywords) {
    const pattern = new RegExp(kw.pattern || kw.keyword, 'i');
    if (pattern.test(content)) {
      matches.push(kw);
    }
  }
  return matches;
}
```

### 积分计算 (points.js)

```javascript
export async function awardPoints(db, userId, actionType, relatedType, relatedId) {
  const rule = await db.get(`SELECT * FROM points_rules WHERE action_type = ? AND is_enabled = 1`, [actionType]);
  if (!rule) return false;

  // 每日上限检查
  if (rule.daily_limit) {
    const today = new Date().toISOString().split('T')[0];
    const todayTotal = await db.get(`
      SELECT SUM(points) as total FROM points_transactions
      WHERE user_id = ? AND action_type = ? AND DATE(created_at) = ?
    `, [userId, actionType, today]);
    if (todayTotal?.total >= rule.daily_limit) return false;
  }

  // 更新积分
  await db.run(`UPDATE points_accounts SET total_points = total_points + ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?`, [rule.points, userId]);
  await db.run(`INSERT INTO points_transactions (user_id, action_type, points, balance_after, related_type, related_id) VALUES (...)`);

  return true;
}
```

---

## 测试验证

### 手动测试清单

1. **通知系统**:
   - @提及用户后，被提及者收到通知
   - 回复帖子后，帖子作者收到通知
   - 点赞后，被点赞者收到通知

2. **舆情监控**:
   - 创建包含关键词的帖子，出现在舆情列表
   - 管理员处理舆情帖子

3. **图片上传**:
   - 上传图片成功，显示预览
   - 点击图片可放大查看

4. **积分系统**:
   - 发帖后积分增加
   - 达到升级阈值自动升级

---

## 常见问题

### Q: TipTap 编辑器图片上传如何集成？

使用 `@tiptap/extension-image` 扩展，自定义图片上传处理：

```javascript
const editor = useEditor({
  extensions: [StarterKit, Image.configure({
    HTMLAttributes: { class: 'editor-image' }
  })],
  content: '<p>初始内容</p>'
});

// 上传图片后插入
editor.chain().focus().setImage({ src: imageUrl }).run();
```

### Q: 如何防止积分刷分？

1. 每日上限限制
2. 唯一操作计数 (同一帖子只能获得一次点赞积分)
3. 删帖扣回积分

### Q: 文件上传目录如何配置？

```javascript
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = `uploads/${req.body.related_type}/${req.body.related_id || 'temp'}`;
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, `${uuidv4()}.${extname(file.originalname)}`);
  }
});
```

---

*本快速开发指南支持开发人员快速上手。*