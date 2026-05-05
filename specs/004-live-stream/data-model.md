# Data Model: 直播模块

**Feature**: 004-live-stream
**Date**: 2026-04-26

## Tables

### 1. lives (直播表)

存储直播活动信息。

```sql
CREATE TABLE IF NOT EXISTS lives (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT,
  start_time DATETIME NOT NULL,
  end_time DATETIME,
  cover_url TEXT,
  status TEXT DEFAULT 'pending',          -- pending/ongoing/ended
  permission_type TEXT DEFAULT 'public',   -- public/private
  stream_url TEXT,                         -- 播放地址
  push_url TEXT,                           -- 推流地址（预留）
  has_recording INTEGER DEFAULT 0,
  recording_url TEXT,
  author_id INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME DEFAULT NULL,
  FOREIGN KEY (author_id) REFERENCES users(id)
);
```

**Field Descriptions**:
| Field | Type | Description |
|-------|------|-------------|
| id | INTEGER | 主键 |
| title | TEXT | 直播标题，必填 |
| description | TEXT | 直播简介 |
| start_time | DATETIME | 开始时间，必填 |
| end_time | DATETIME | 结束时间（直播结束时填） |
| cover_url | TEXT | 封面图片URL |
| status | TEXT | 状态：pending(未开始)/ongoing(进行中)/ended(已结束) |
| permission_type | TEXT | 权限类型：public(公开)/private(私有) |
| stream_url | TEXT | 播放流地址 |
| push_url | TEXT | 推流地址（预留对接真实服务） |
| has_recording | INTEGER | 是否有录制：0/1 |
| recording_url | TEXT | 录制文件地址 |
| author_id | INTEGER | 创建者ID，关联users表 |
| deleted_at | DATETIME | 软删除时间 |

**Indexes**:
- `idx_lives_status` ON (status) - 按状态筛选
- `idx_lives_start_time` ON (start_time) - 按时间排序
- `idx_lives_author` ON (author_id) - 按创建者查询

---

### 2. live_reservations (预约表)

存储用户预约记录。

```sql
CREATE TABLE IF NOT EXISTS live_reservations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  live_id INTEGER NOT NULL,
  reminded INTEGER DEFAULT 0,              -- 是否已提醒
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (live_id) REFERENCES lives(id),
  UNIQUE(user_id, live_id)                 -- 每用户每直播只能预约一次
);
```

**Indexes**:
- `idx_reservations_live` ON (live_id) - 查询某直播的预约用户
- `idx_reservations_reminded` ON (reminded, live_id) - 查询待提醒记录

---

### 3. live_chats (聊天消息表)

存储直播过程中的聊天消息。

```sql
CREATE TABLE IF NOT EXISTS live_chats (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  live_id INTEGER NOT NULL,
  content TEXT NOT NULL,
  user_name TEXT,                          -- 发送者昵称（冗余存储）
  user_avatar TEXT,                        -- 发送者头像（冗余存储）
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (live_id) REFERENCES lives(id)
);
```

**Indexes**:
- `idx_chats_live_time` ON (live_id, created_at DESC) - 查询某直播的消息历史

---

### 4. live_stats (统计表)

存储直播统计数据。

```sql
CREATE TABLE IF NOT EXISTS live_stats (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  live_id INTEGER NOT NULL UNIQUE,
  peak_viewers INTEGER DEFAULT 0,          -- 峰值观看人数
  total_viewers INTEGER DEFAULT 0,         -- 累计观看人数
  total_view_time INTEGER DEFAULT 0,       -- 总观看时长(秒)
  avg_duration REAL DEFAULT 0,             -- 平均观看时长(秒)
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (live_id) REFERENCES lives(id)
);
```

---

### 5. live_view_logs (观看记录表)

记录用户观看行为，用于计算统计数据。

```sql
CREATE TABLE IF NOT EXISTS live_view_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  live_id INTEGER NOT NULL,
  join_time DATETIME NOT NULL,
  leave_time DATETIME,
  duration INTEGER,                        -- 观看时长(秒)
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (live_id) REFERENCES lives(id)
);
```

**Indexes**:
- `idx_view_logs_live` ON (live_id) - 计算统计
- `idx_view_logs_leave` ON (leave_time) - 查找未结束记录

---

## Relationships

```
users ──┬── lives (1:N, author)
        ├── live_reservations (1:N)
        ├── live_chats (1:N)
        └── live_view_logs (1:N)

lives ──┬── live_reservations (1:N)
        ├── live_chats (1:N)
        ├── live_stats (1:1)
        └── live_view_logs (1:N)
```

---

## State Transitions

### live.status

```text
pending → ongoing → ended
   │         │
   │    (开始直播)
   │         │
(创建)   (结束直播)
```

**Rules**:
- 只有 author 或 admin 可以将 pending → ongoing
- 只有 author 或 admin 可以将 ongoing → ended
- ended 状态不可逆转

---

## Validation Rules

| Table | Field | Rule |
|-------|-------|------|
| lives | title | NOT NULL, max 100 chars |
| lives | start_time | NOT NULL, must be future on create |
| lives | status | ENUM: pending/ongoing/ended |
| lives | permission_type | ENUM: public/private |
| live_reservations | (user_id, live_id) | UNIQUE |
| live_chats | content | NOT NULL, max 500 chars |