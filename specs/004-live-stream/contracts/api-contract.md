# API Contract: 直播模块

**Feature**: 004-live-stream
**Date**: 2026-04-26
**Base URL**: `/api`

---

## REST API Endpoints

### 1. 直播管理

#### GET /api/lives

获取直播列表。

**Request**:
```json
{
  "page": 1,
  "limit": 10,
  "status": "pending|ongoing|ended|all",
  "keyword": "搜索关键词"
}
```

**Response**:
```json
{
  "lives": [
    {
      "id": 1,
      "title": "新员工培训",
      "description": "...",
      "start_time": "2026-04-28T14:00:00",
      "cover_url": "/uploads/cover1.jpg",
      "status": "pending",
      "permission_type": "public",
      "author_name": "管理员",
      "author_avatar": "/default-avatar.png",
      "reservation_count": 15,
      "is_reserved": false,
      "can_edit": false
    }
  ],
  "total": 20,
  "page": 1,
  "limit": 10
}
```

---

#### POST /api/lives

创建直播。

**Headers**: `x-user-id: <user_id>`

**Request**:
```json
{
  "title": "产品发布会",
  "description": "介绍新产品功能",
  "start_time": "2026-04-28T14:00:00",
  "cover_url": "/uploads/cover.jpg",
  "permission_type": "public"
}
```

**Response**:
```json
{
  "id": 1,
  "title": "产品发布会",
  "description": "介绍新产品功能",
  "start_time": "2026-04-28T14:00:00",
  "status": "pending",
  "stream_url": "https://example.com/live/1.flv",
  "author_id": 1
}
```

**Errors**:
- 400: 标题为空 / 开始时间无效
- 401: 未登录

---

#### GET /api/lives/:id

获取直播详情。

**Headers**: `x-user-id: <user_id>`

**Response**:
```json
{
  "id": 1,
  "title": "产品发布会",
  "description": "...",
  "start_time": "2026-04-28T14:00:00",
  "end_time": null,
  "cover_url": "/uploads/cover.jpg",
  "status": "ongoing",
  "permission_type": "public",
  "stream_url": "https://example.com/live/1.flv",
  "recording_url": null,
  "has_recording": false,
  "author_id": 1,
  "author_name": "管理员",
  "author_avatar": "/default-avatar.png",
  "is_reserved": true,
  "can_edit": true,
  "can_view": true,
  "current_viewers": 50,
  "reservation_count": 30
}
```

**Errors**:
- 404: 直播不存在
- 403: 无权限观看（私有直播）

---

#### PUT /api/lives/:id

编辑直播信息。

**Headers**: `x-user-id: <user_id>`

**Request**:
```json
{
  "title": "更新后的标题",
  "description": "更新后的描述",
  "start_time": "2026-04-29T10:00:00",
  "cover_url": "/uploads/new-cover.jpg"
}
```

**Response**:
```json
{
  "success": true,
  "data": { /* 更新后的直播信息 */ }
}
```

**Errors**:
- 403: 无权限编辑
- 400: 直播已开始或已结束

---

#### DELETE /api/lives/:id

删除直播（软删除）。

**Headers**: `x-user-id: <user_id>`

**Response**:
```json
{
  "success": true
}
```

**Errors**:
- 403: 无权限删除
- 404: 直播不存在

---

#### PUT /api/lives/:id/start

开始直播。

**Headers**: `x-user-id: <user_id>`

**Response**:
```json
{
  "success": true,
  "stream_url": "https://example.com/live/1.flv"
}
```

**Errors**:
- 403: 无权限操作
- 400: 直播状态不允许开始

---

#### PUT /api/lives/:id/end

结束直播。

**Headers**: `x-user-id: <user_id>`

**Response**:
```json
{
  "success": true,
  "has_recording": true,
  "recording_url": "/recordings/live_1.mp4"
}
```

---

### 2. 预约管理

#### POST /api/lives/:id/reserve

预约直播。

**Headers**: `x-user-id: <user_id>`

**Response**:
```json
{
  "success": true,
  "reservation_count": 31
}
```

**Errors**:
- 400: 已预约 / 直播已开始

---

#### DELETE /api/lives/:id/reserve

取消预约。

**Headers**: `x-user-id: <user_id>`

**Response**:
```json
{
  "success": true,
  "reservation_count": 30
}
```

---

### 3. 聊天消息

#### GET /api/lives/:id/chats

获取聊天历史。

**Request**:
```json
{
  "page": 1,
  "limit": 50,
  "before": "消息ID（获取更早消息）"
}
```

**Response**:
```json
{
  "chats": [
    {
      "id": 1,
      "user_id": 2,
      "user_name": "张三",
      "user_avatar": "/avatar.jpg",
      "content": "期待！",
      "created_at": "2026-04-28T14:05:00"
    }
  ],
  "total": 100
}
```

---

### 4. 统计数据

#### GET /api/lives/:id/stats

获取直播统计。

**Headers**: `x-user-id: <user_id>` (仅创建者或管理员可查看)

**Response**:
```json
{
  "live_id": 1,
  "peak_viewers": 80,
  "total_viewers": 120,
  "avg_duration": 1800,
  "current_viewers": 50,
  "status": "ongoing"
}
```

---

## WebSocket Events

### 连接

**URL**: `ws://localhost:3001`

**Client → Server Events**:

| Event | Data | Description |
|-------|------|-------------|
| `join_live` | `{ live_id: number, user_id: number }` | 加入直播间 |
| `leave_live` | `{ live_id: number }` | 离开直播间 |
| `send_chat` | `{ live_id: number, content: string }` | 发送聊天消息 |

**Server → Client Events**:

| Event | Data | Description |
|-------|------|-------------|
| `chat` | `{ id, user_id, user_name, user_avatar, content, created_at }` | 新聊天消息 |
| `viewer_count` | `{ live_id, count }` | 观看人数更新 |
| `live_started` | `{ live_id }` | 直播开始通知 |
| `live_ended` | `{ live_id, has_recording }` | 直播结束通知 |
| `error` | `{ message }` | 错误消息 |

---

## Error Codes

| Code | Message | Description |
|------|---------|-------------|
| 400 | 参数错误 | 缺少必填字段或字段格式错误 |
| 401 | 未登录 | 缺少 x-user-id header |
| 403 | 无权限 | 没有操作权限 |
| 404 | 不存在 | 直播不存在或已删除 |
| 409 | 冲突 | 已预约/已开始等状态冲突 |
| 500 | 服务器错误 | 内部错误 |