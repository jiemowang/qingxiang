# API Contract: 通知系统

**Module**: Notifications (FR-NT-001 ~ FR-NT-009)
**Base Path**: `/api/notifications`
**Auth**: Header `X-User-Id` (开发环境) / JWT Token (生产环境)

---

## Endpoints

### 1. 获取通知列表

**Endpoint**: `GET /api/notifications`

**Query Parameters**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `type` | string | 否 | 通知类型筛选 (mention, reply, like, system, sentiment) |
| `is_read` | boolean | 否 | 是否已读筛选 |
| `page` | integer | 否 | 页码 (默认 1) |
| `limit` | integer | 否 | 每页数量 (默认 20, 最大 50) |

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "id": 1,
        "type": "mention",
        "title": "用户张三在帖子中提及了你",
        "content": "@你 这个方案怎么样？",
        "related_type": "post",
        "related_id": 123,
        "sender": {
          "id": 10,
          "username": "张三",
          "avatar": "/uploads/avatars/10.jpg"
        },
        "is_read": false,
        "created_at": "2026-04-18T10:30:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 45,
      "total_pages": 3
    }
  }
}
```

---

### 2. 获取未读通知数量

**Endpoint**: `GET /api/notifications/unread-count`

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "unread_count": 5,
    "unread_by_type": {
      "mention": 2,
      "reply": 2,
      "like": 1,
      "system": 0
    }
  }
}
```

---

### 3. 标记单条通知已读

**Endpoint**: `PUT /api/notifications/:id/read`

**Path Parameters**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `id` | integer | 是 | 通知 ID |

**Response** (200 OK):
```json
{
  "success": true,
  "message": "通知已标记为已读"
}
```

**Error** (404 Not Found):
```json
{
  "success": false,
  "error": "通知不存在"
}
```

---

### 4. 标记所有通知已读

**Endpoint**: `PUT /api/notifications/read-all`

**Query Parameters**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `type` | string | 否 | 仅标记指定类型 (可选) |

**Response** (200 OK):
```json
{
  "success": true,
  "message": "已标记 5 条通知为已读"
}
```

---

### 5. 获取通知设置

**Endpoint**: `GET /api/notifications/settings`

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "settings": {
      "mention": true,
      "reply": true,
      "like": true,
      "system": true
    }
  }
}
```

---

### 6. 更新通知设置

**Endpoint**: `PUT /api/notifications/settings`

**Request Body**:
```json
{
  "settings": {
    "mention": true,
    "reply": true,
    "like": false,
    "system": true
  }
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "message": "通知设置已更新"
}
```

---

### 7. 删除通知

**Endpoint**: `DELETE /api/notifications/:id`

**Path Parameters**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `id` | integer | 是 | 通知 ID |

**Response** (200 OK):
```json
{
  "success": true,
  "message": "通知已删除"
}
```

---

### 8. 管理员发布系统通知

**Endpoint**: `POST /api/notifications/system` (管理员)

**Request Body**:
```json
{
  "title": "系统维护通知",
  "content": "系统将于今晚 10:00-12:00 进行维护，请提前保存工作。",
  "target_users": "all"  // "all" 或 ["user_id1", "user_id2"]
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "message": "系统通知已发布",
  "data": {
    "sent_count": 100
  }
}
```

**Error** (403 Forbidden):
```json
{
  "success": false,
  "error": "无权限发布系统通知"
}
```

---

## 通知触发规则

| 触发场景 | 通知类型 | 标题模板 | 接收者 |
|----------|----------|----------|--------|
| @提及 | mention | "用户{sender}在帖子中提及了你" | 被@用户 |
| 帖子被回复 | reply | "用户{sender}回复了你的帖子" | 帖子作者 |
| 评论被回复 | reply | "用户{sender}回复了你的评论" | 评论作者 |
| 帖子被点赞 | like | "用户{sender}点赞了你的帖子" | 帖子作者 |
| 评论被点赞 | like | "用户{sender}点赞了你的评论" | 评论作者 |
| 管理员发布 | system | "{title}" | 指定用户/全员 |

---

## 错误码

| 状态码 | 说明 |
|--------|------|
| 200 | 成功 |
| 400 | 参数错误 |
| 401 | 未登录 |
| 403 | 无权限 |
| 404 | 通知不存在 |
| 500 | 服务器错误 |

---

*本契约文档支持通知系统模块开发。*