# Data Model: 投票问卷模块

**Date**: 2026-04-26
**Branch**: `003-vote-survey`

## Database Tables

### votes - 投票主表

```sql
CREATE TABLE IF NOT EXISTS votes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT,
  vote_type TEXT DEFAULT 'single',  -- 'single' 单选, 'multiple' 多选
  max_choices INTEGER DEFAULT 1,    -- 多选时最大选择数
  is_anonymous INTEGER DEFAULT 0,   -- 0 实名, 1 匿名
  allow_change INTEGER DEFAULT 0,   -- 0 不允许修改, 1 允许修改投票
  deadline DATETIME,                -- 截止时间，NULL表示无限期
  is_closed INTEGER DEFAULT 0,      -- 0 进行中, 1 手动关闭
  author_id INTEGER NOT NULL,
  created_at DATETIME DEFAULT (datetime('now', 'localtime')),
  updated_at DATETIME DEFAULT (datetime('now', 'localtime')),
  deleted_at DATETIME,              -- 软删除
  FOREIGN KEY (author_id) REFERENCES users(id)
);
```

### vote_options - 投票选项表

```sql
CREATE TABLE IF NOT EXISTS vote_options (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vote_id INTEGER NOT NULL,
  content TEXT NOT NULL,            -- 选项文本
  sort_order INTEGER DEFAULT 0,     -- 排序顺序
  vote_count INTEGER DEFAULT 0,     -- 该选项票数统计
  created_at DATETIME DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (vote_id) REFERENCES votes(id) ON DELETE CASCADE
);
```

### vote_records - 投票记录表

```sql
CREATE TABLE IF NOT EXISTS vote_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vote_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  option_ids TEXT NOT NULL,         -- JSON数组存储选择的选项ID
  created_at DATETIME DEFAULT (datetime('now', 'localtime')),
  updated_at DATETIME DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (vote_id) REFERENCES votes(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 创建唯一索引防止重复投票
CREATE UNIQUE INDEX IF NOT EXISTS idx_vote_user ON vote_records(vote_id, user_id);
```

## Indexes

```sql
-- 投票列表查询优化
CREATE INDEX IF NOT EXISTS idx_votes_author ON votes(author_id);
CREATE INDEX IF NOT EXISTS idx_votes_deadline ON votes(deadline);
CREATE INDEX IF NOT EXISTS idx_votes_deleted ON votes(deleted_at);

-- 选项查询优化
CREATE INDEX IF NOT EXISTS idx_options_vote ON vote_options(vote_id);

-- 记录查询优化
CREATE INDEX IF NOT EXISTS idx_records_vote ON vote_records(vote_id);
```

## Entity Relationships

```
users ──1:N──> votes (author)
votes ──1:N──> vote_options
votes ──1:N──> vote_records
users ──1:N──> vote_records (voter)
```

## Default Data

```sql
-- 无默认数据，用户自行创建投票
```