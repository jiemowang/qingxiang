# Data Model: 论坛模块完善与增强

**Feature**: 001-forum-enhancements
**Date**: 2026-04-18
**Database**: SQLite (sql.js)

---

## 实体总览

| 实体 | 表名 | 说明 | 优先级 |
|------|------|------|--------|
| 舆情关键词 | `sentiment_keywords` | 舆情关键词配置 | P1 |
| 舆情帖子 | `sentiment_posts` | 被标记的舆情帖子记录 | P1 |
| 通知 | `notifications` | 用户通知记录 | P1 |
| 举报 | `reports` | 用户举报记录 | P2 |
| 附件 | `attachments` | 上传的文件记录 | P2 |
| 积分账户 | `points_accounts` | 用户积分账户 | P2 |
| 积分明细 | `points_transactions` | 积分变动记录 | P2 |
| 用户等级 | `user_levels` | 等级配置 | P2 |
| 积分规则 | `points_rules` | 积分规则配置 | P2 |

---

## 表结构定义

### 1. 舆情关键词表 (sentiment_keywords)

```sql
CREATE TABLE sentiment_keywords (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  keyword VARCHAR(50) NOT NULL,           -- 关键词
  category VARCHAR(20) NOT NULL,          -- 类别: hr, complaint, labor, other
  severity VARCHAR(10) NOT NULL,          -- 严重程度: low, medium, high, critical
  pattern VARCHAR(200),                   -- 正则表达式模式
  is_enabled BOOLEAN DEFAULT 1,           -- 是否启用
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME                      -- 软删除
);

CREATE INDEX idx_sentiment_keywords_keyword ON sentiment_keywords(keyword);
CREATE INDEX idx_sentiment_keywords_enabled ON sentiment_keywords(is_enabled);
```

**字段说明**:
- `keyword`: 关键词文本，用于显示
- `pattern`: 正则表达式，支持多种表达方式
- `severity`: 决定预警级别和通知优先级

---

### 2. 舆情帖子表 (sentiment_posts)

```sql
CREATE TABLE sentiment_posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER NOT NULL,               -- 关联帖子 ID
  keyword_ids JSON,                       -- 触发的关键词 ID 列表
  matched_keywords JSON,                  -- 匹配的关键词文本列表
  severity VARCHAR(10) NOT NULL,          -- 最高严重程度
  heat_score INTEGER DEFAULT 0,           -- 热度分数 (评论数+浏览数)
  status VARCHAR(20) DEFAULT 'pending',   -- 状态: pending, confirmed, dismissed, resolved
  reviewed_by INTEGER,                    -- 审核人 ID
  reviewed_at DATETIME,                   -- 审核时间
  review_notes TEXT,                      -- 审核备注
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewed_by) REFERENCES users(id)
);

CREATE INDEX idx_sentiment_posts_post ON sentiment_posts(post_id);
CREATE INDEX idx_sentiment_posts_status ON sentiment_posts(status);
CREATE INDEX idx_sentiment_posts_severity ON sentiment_posts(severity);
```

**状态流转**:
```
pending → confirmed → resolved
pending → dismissed
```

---

### 3. 通知表 (notifications)

```sql
CREATE TABLE notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,               -- 接收用户 ID
  type VARCHAR(20) NOT NULL,              -- 类型: mention, reply, like, system, sentiment
  title VARCHAR(200) NOT NULL,            -- 标题
  content TEXT,                           -- 内容
  related_type VARCHAR(20),               -- 关联对象类型: post, comment, user
  related_id INTEGER,                     -- 关联对象 ID
  sender_id INTEGER,                      -- 发送者 ID (系统通知为空)
  is_read BOOLEAN DEFAULT 0,              -- 是否已读
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id) REFERENCES users(id)
);

CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_read ON notifications(user_id, is_read);
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_created ON notifications(created_at DESC);
```

**通知类型**:
- `mention`: @提及通知
- `reply`: 回复通知
- `like`: 点赞通知
- `system`: 系统通知 (管理员发布)
- `sentiment`: 舆情预警通知 (仅管理员)

---

### 4. 举报表 (reports)

```sql
CREATE TABLE reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reporter_id INTEGER NOT NULL,           -- 举报人 ID
  target_type VARCHAR(20) NOT NULL,       -- 举报对象类型: post, comment
  target_id INTEGER NOT NULL,             -- 举报对象 ID
  reason VARCHAR(20) NOT NULL,            -- 举报原因: spam, abuse, adult, political, other
  notes TEXT,                             -- 举报备注
  status VARCHAR(20) DEFAULT 'pending',   -- 状态: pending, resolved, dismissed
  handler_id INTEGER,                     -- 处理人 ID
  handled_at DATETIME,                    -- 处理时间
  handle_result VARCHAR(20),              -- 处理结果: deleted, ignored, banned
  handle_notes TEXT,                      -- 处理备注
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (reporter_id) REFERENCES users(id),
  FOREIGN KEY (handler_id) REFERENCES users(id)
);

CREATE INDEX idx_reports_reporter ON reports(reporter_id);
CREATE INDEX idx_reports_target ON reports(target_type, target_id);
CREATE INDEX idx_reports_status ON reports(status);
-- 防止重复举报
CREATE UNIQUE INDEX idx_reports_unique ON reports(reporter_id, target_type, target_id);
```

**举报原因选项**:
- `spam`: 广告/垃圾内容
- `abuse`: 辱骂/人身攻击
- `adult`: 色情/低俗内容
- `political`: 政治/敏感话题
- `other`: 其他

---

### 5. 附件表 (attachments)

```sql
CREATE TABLE attachments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  filename VARCHAR(100) NOT NULL,         -- 原始文件名
  stored_name VARCHAR(100) NOT NULL,      -- 存储文件名 (UUID)
  filepath VARCHAR(200) NOT NULL,         -- 存储路径
  filetype VARCHAR(20) NOT NULL,          -- 文件类型: image, attachment
  mimetype VARCHAR(50) NOT NULL,          -- MIME 类型
  filesize INTEGER NOT NULL,              -- 文件大小 (bytes)
  uploader_id INTEGER NOT NULL,           -- 上传者 ID
  related_type VARCHAR(20) NOT NULL,      -- 关联对象类型: post, comment
  related_id INTEGER NOT NULL,            -- 关联对象 ID
  download_count INTEGER DEFAULT 0,       -- 下载次数
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (uploader_id) REFERENCES users(id),
  FOREIGN KEY (related_id) REFERENCES posts(id) ON DELETE CASCADE
);

CREATE INDEX idx_attachments_uploader ON attachments(uploader_id);
CREATE INDEX idx_attachments_related ON attachments(related_type, related_id);
```

**文件类型**:
- `image`: 图片 (jpg, png, gif, webp)
- `attachment`: 附件 (pdf, doc, docx, xlsx, txt, zip)

---

### 6. 积分账户表 (points_accounts)

```sql
CREATE TABLE points_accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL UNIQUE,        -- 用户 ID (唯一)
  total_points INTEGER DEFAULT 0,         -- 总积分
  level INTEGER DEFAULT 1,                -- 当前等级
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_points_accounts_user ON points_accounts(user_id);
CREATE INDEX idx_points_accounts_level ON points_accounts(level);
```

---

### 7. 积分明细表 (points_transactions)

```sql
CREATE TABLE points_transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,               -- 用户 ID
  action_type VARCHAR(30) NOT NULL,       -- 操作类型
  points INTEGER NOT NULL,                -- 积分变动 (正数增加, 负数减少)
  balance_after INTEGER NOT NULL,         -- 变动后余额
  related_type VARCHAR(20),               -- 关联对象类型
  related_id INTEGER,                     -- 关联对象 ID
  notes VARCHAR(200),                     -- 备注
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_points_transactions_user ON points_transactions(user_id);
CREATE INDEX idx_points_transactions_action ON points_transactions(action_type);
CREATE INDEX idx_points_transactions_date ON points_transactions(created_at DESC);
```

**操作类型**:
- `create_post`: 发帖获得积分
- `create_comment`: 评论获得积分
- `receive_like`: 被点赞获得积分
- `marked_essence`: 精华帖奖励
- `revert_post`: 删帖扣回积分
- `revert_comment`: 删评论扣回积分
- `admin_adjust`: 管理员调整

---

### 8. 用户等级配置表 (user_levels)

```sql
CREATE TABLE user_levels (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  level INTEGER NOT NULL UNIQUE,          -- 等级编号
  name VARCHAR(30) NOT NULL,              -- 等级名称
  min_points INTEGER NOT NULL,            -- 所需最低积分
  icon VARCHAR(50),                       -- 等级图标/徽章
  description VARCHAR(100),               -- 等级描述
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_user_levels_level ON user_levels(level);
CREATE INDEX idx_user_levels_points ON user_levels(min_points);
```

**预设等级**:
| 等级 | 名称 | 所需积分 |
|------|------|----------|
| 1 | 新手 | 0 |
| 2 | 见习 | 50 |
| 3 | 熟练 | 200 |
| 4 | 精通 | 500 |
| 5 | 专家 | 1000 |
| 6 | 大师 | 2000 |
| 7 | 钻石 | 5000 |

---

### 9. 积分规则配置表 (points_rules)

```sql
CREATE TABLE points_rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  action_type VARCHAR(30) NOT NULL UNIQUE, -- 操作类型
  points INTEGER NOT NULL,                -- 基础积分
  daily_limit INTEGER,                    -- 每日上限 (null 表示无上限)
  description VARCHAR(100),               -- 规则描述
  is_enabled BOOLEAN DEFAULT 1,           -- 是否启用
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_points_rules_action ON points_rules(action_type);
CREATE INDEX idx_points_rules_enabled ON points_rules(is_enabled);
```

**预设规则**:
| 操作类型 | 积分 | 每日上限 |
|----------|------|----------|
| create_post | 5 | 20 |
| create_comment | 2 | 30 |
| receive_like | 1 | 50 |
| marked_essence | 20 | null |

---

## 现有表修改

### posts 表修改

```sql
-- 添加字段: 是否包含图片
ALTER TABLE posts ADD COLUMN has_images BOOLEAN DEFAULT 0;
ALTER TABLE posts ADD COLUMN image_count INTEGER DEFAULT 0;

-- 添加字段: 内容格式 (text/html)
ALTER TABLE posts ADD COLUMN content_type VARCHAR(10) DEFAULT 'text';
```

### comments 表修改

```sql
-- 添加字段: 是否包含图片
ALTER TABLE comments ADD COLUMN has_images BOOLEAN DEFAULT 0;
ALTER TABLE comments ADD COLUMN image_count INTEGER DEFAULT 0;

-- 添加字段: 内容格式
ALTER TABLE comments ADD COLUMN content_type VARCHAR(10) DEFAULT 'text';
```

### users 表修改

```sql
-- 添加字段: 积分显示
ALTER TABLE users ADD COLUMN points INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN level INTEGER DEFAULT 1;

-- 添加字段: 通知设置
ALTER TABLE users ADD COLUMN notification_settings JSON DEFAULT '{"mention":true,"reply":true,"like":true,"system":true}';
```

---

## 关系图

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   users     │────→│   posts     │────→│  comments   │
│             │     │             │     │             │
│ +points     │     │ +has_images │     │ +has_images │
│ +level      │     │ +content_type│     │ +content_type│
└──────┬──────┘     └──────┬──────┘     └──────┬──────┘
       │                   │                   │
       │                   │                   │
       ▼                   ▼                   ▼
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│points_      │     │sentiment_   │     │attachments  │
│accounts     │     │posts        │     │             │
└──────┬──────┘     └──────┬──────┘     └──────┬──────┘
       │                   │                   │
       ▼                   │                   │
┌─────────────┐            │                   │
│points_      │            │                   │
│transactions │            │                   │
└──────┬──────┘            │                   │
       │                   │                   │
       ▼                   ▼                   ▼
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│notifications│     │reports      │     │attachments  │
└──────┬──────┘     └──────┬──────┘     │ (shared)    │
       │                   │             └─────────────┘
       ▼                   ▼
┌─────────────┐     ┌─────────────┐
│user_levels  │     │sentiment_   │
└──────┬──────┘     │keywords     │
       │             └─────────────┘
       ▼
┌─────────────┐
│points_rules │
└─────────────┘
```

---

## 数据迁移计划

1. **新增表**: 按优先级顺序创建新表
2. **修改现有表**: 使用 ALTER TABLE 添加新字段
3. **初始化数据**: 插入预设等级和规则配置
4. **回滚支持**: 每次变更前备份，支持回滚

---

*本数据模型文档支持 Phase 1 API 契约设计。*