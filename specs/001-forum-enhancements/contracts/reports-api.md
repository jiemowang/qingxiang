# API Contract: 帖子举报

**Module**: Reports (FR-EB-001 ~ FR-EB-007)
**Base Path**: `/api/reports`
**Auth**: Header `X-User-Id`

---

## Endpoints

### 1. 提交举报

**Endpoint**: `POST /api/reports`

**Request Body**:
```json
{
  "target_type": "post",    // post 或 comment
  "target_id": 123,
  "reason": "spam",         // spam, abuse, adult, political, other
  "notes": "这是广告内容"
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "message": "举报已提交，我们会尽快处理"
}
```

**Error** (400 Bad Request):
```json
{
  "success": false,
  "error": "您已举报过此内容"
}
```

---

### 2. 获取举报列表 (管理员)

**Endpoint**: `GET /api/reports`

**Query Parameters**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `status` | string | 否 | 状态筛选 (pending, resolved, dismissed) |
| `reason` | string | 否 | 原因筛选 |
| `target_type` | string | 否 | 对象类型筛选 |
| `page` | integer | 否 | 页码 |
| `limit` | integer | 否 | 每页数量 |

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "reports": [
      {
        "id": 1,
        "target_type": "post",
        "target_id": 123,
        "target": {
          "id": 123,
          "title": "帖子标题",
          "content": "...",
          "author": {
            "id": 10,
            "username": "张三"
          }
        },
        "reason": "spam",
        "notes": "这是广告内容",
        "reporter": {
          "id": 5,
          "username": "举报者"
        },
        "status": "pending",
        "created_at": "2026-04-18T10:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 30
    }
  }
}
```

---

### 3. 获取举报详情 (管理员)

**Endpoint**: `GET /api/reports/:id`

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "id": 1,
    "target_type": "post",
    "target_id": 123,
    "target": {
      "id": 123,
      "title": "...",
      "content": "...",
      "author": { "id": 10, "username": "张三" }
    },
    "reason": "spam",
    "notes": "这是广告内容",
    "reporter": { "id": 5, "username": "举报者" },
    "status": "pending",
    "history": [
      {
        "handler_id": 1,
        "handled_at": "2026-04-18T11:00:00Z",
        "result": "deleted",
        "notes": "已删除"
      }
    ]
  }
}
```

---

### 4. 处理举报 (管理员)

**Endpoint**: `PUT /api/reports/:id/process`

**Request Body**:
```json
{
  "result": "deleted",      // deleted, ignored, banned
  "notes": "确认是广告，已删除帖子"
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "message": "举报已处理",
  "data": {
    "result": "deleted",
    "action_taken": "帖子已被删除"
  }
}
```

**处理结果说明**:
| result | 执行操作 |
|--------|----------|
| deleted | 删除被举报内容 |
| ignored | 忽略举报，内容保留 |
| banned | 封禁发布者 (同时删除内容) |

---

### 5. 获取我的举报记录

**Endpoint**: `GET /api/reports/my`

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "reports": [
      {
        "id": 1,
        "target_type": "post",
        "target_id": 123,
        "reason": "spam",
        "status": "resolved",
        "result": "deleted",
        "created_at": "2026-04-18T10:00:00Z"
      }
    ]
  }
}
```

---

### 6. 获取举报统计 (管理员)

**Endpoint**: `GET /api/reports/stats`

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "total": 100,
    "pending": 20,
    "resolved": 60,
    "dismissed": 20,
    "by_reason": {
      "spam": 30,
      "abuse": 25,
      "adult": 10,
      "political": 5,
      "other": 30
    },
    "avg_handle_time": "2.5h"
  }
}
```

---

## 举报原因说明

| 原因 | 代码 | 说明 |
|------|------|------|
| 广告/垃圾 | spam | 推销、广告、垃圾信息 |
| 辱骂/攻击 | abuse | 人身攻击、辱骂 |
| 色情/低俗 | adult | 色情、低俗内容 |
| 政治/敏感 | political | 政治敏感话题 |
| 其他 | other | 其他违规内容 |

---

## 防重复举报机制

- 同一用户对同一内容只能举报一次
- 唯一索引: `(reporter_id, target_type, target_id)`
- 前端显示"已举报"状态

---

## 错误码

| 状态码 | 说明 |
|--------|------|
| 200 | 成功 |
| 400 | 参数错误/重复举报 |
| 401 | 未登录 |
| 403 | 非管理员 |
| 404 | 举报不存在 |
| 500 | 服务器错误 |

---

*本契约文档支持帖子举报模块开发。*