# API Contract: 舆情监控

**Module**: Sentiment Monitoring (FR-OM-001 ~ FR-OM-007)
**Base Path**: `/api/sentiment`
**Auth**: Header `X-User-Id` (管理员权限)

---

## Endpoints

### 1. 获取舆情关键词列表

**Endpoint**: `GET /api/sentiment/keywords`

**Query Parameters**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `category` | string | 否 | 类别筛选 (hr, complaint, labor, other) |
| `severity` | string | 否 | 严重程度筛选 |
| `is_enabled` | boolean | 否 | 是否启用筛选 |

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "keywords": [
      {
        "id": 1,
        "keyword": "离职",
        "category": "hr",
        "severity": "high",
        "pattern": "离职|quit|辞职",
        "is_enabled": true,
        "created_at": "2026-04-18T10:00:00Z"
      }
    ]
  }
}
```

---

### 2. 创建舆情关键词

**Endpoint**: `POST /api/sentiment/keywords` (管理员)

**Request Body**:
```json
{
  "keyword": "裁员",
  "category": "hr",
  "severity": "critical",
  "pattern": "裁员|裁员计划|裁员名单"
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "message": "关键词已创建",
  "data": {
    "id": 2,
    "keyword": "裁员"
  }
}
```

---

### 3. 更新舆情关键词

**Endpoint**: `PUT /api/sentiment/keywords/:id` (管理员)

**Path Parameters**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `id` | integer | 是 | 关键词 ID |

**Request Body**:
```json
{
  "keyword": "裁员",
  "severity": "high",
  "is_enabled": true
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "message": "关键词已更新"
}
```

---

### 4. 删除舆情关键词

**Endpoint**: `DELETE /api/sentiment/keywords/:id` (管理员)

**Response** (200 OK):
```json
{
  "success": true,
  "message": "关键词已删除"
}
```

---

### 5. 获取舆情帖子列表

**Endpoint**: `GET /api/sentiment/posts`

**Query Parameters**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `status` | string | 否 | 状态筛选 (pending, confirmed, dismissed, resolved) |
| `severity` | string | 否 | 严重程度筛选 |
| `page` | integer | 否 | 页码 |
| `limit` | integer | 否 | 每页数量 |

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "posts": [
      {
        "id": 1,
        "post_id": 123,
        "post": {
          "id": 123,
          "title": "关于公司裁员的消息",
          "content": "...",
          "author": {
            "id": 10,
            "username": "匿名用户"
          },
          "created_at": "2026-04-18T10:00:00Z"
        },
        "matched_keywords": ["裁员", "离职"],
        "severity": "critical",
        "heat_score": 50,
        "status": "pending",
        "created_at": "2026-04-18T10:05:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 15
    }
  }
}
```

---

### 6. 获取舆情详情

**Endpoint**: `GET /api/sentiment/posts/:id`

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "id": 1,
    "post_id": 123,
    "post": {
      "id": 123,
      "title": "...",
      "content": "...",
      "comment_count": 10,
      "view_count": 100
    },
    "matched_keywords": [
      {
        "keyword": "裁员",
        "category": "hr",
        "severity": "critical"
      }
    ],
    "severity": "critical",
    "heat_score": 50,
    "status": "pending",
    "review_history": [
      {
        "reviewed_by": 5,
        "reviewed_at": "2026-04-18T11:00:00Z",
        "action": "confirmed",
        "notes": "确认是舆情帖子"
      }
    ]
  }
}
```

---

### 7. 处理舆情帖子

**Endpoint**: `PUT /api/sentiment/posts/:id/process` (管理员)

**Request Body**:
```json
{
  "action": "confirmed",  // confirmed, dismissed, resolved
  "notes": "已确认，需关注后续评论"
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "message": "舆情帖子已处理",
  "data": {
    "status": "confirmed"
  }
}
```

---

### 8. 获取舆情统计

**Endpoint**: `GET /api/sentiment/stats`

**Query Parameters**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `start_date` | string | 否 | 开始日期 |
| `end_date` | string | 否 | 结束日期 |

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "total_count": 50,
    "by_status": {
      "pending": 10,
      "confirmed": 20,
      "dismissed": 15,
      "resolved": 5
    },
    "by_severity": {
      "low": 10,
      "medium": 20,
      "high": 15,
      "critical": 5
    },
    "by_category": {
      "hr": 20,
      "complaint": 15,
      "labor": 10,
      "other": 5
    },
    "trend": [
      { "date": "2026-04-17", "count": 5 },
      { "date": "2026-04-18", "count": 10 }
    ]
  }
}
```

---

## 舆情检测流程

```
用户发帖/评论 → 内容检测 → 匹配关键词 → 记录舆情帖子 → 通知管理员
                                ↓
                            未匹配 → 正常流程
```

**检测时机**:
- 帖子创建时
- 帖子编辑时
- 评论创建时

**热度计算**:
```javascript
heat_score = comment_count * 5 + view_count * 0.1
```

---

## 错误码

| 状态码 | 说明 |
|--------|------|
| 200 | 成功 |
| 400 | 参数错误 |
| 401 | 未登录 |
| 403 | 非管理员 |
| 404 | 关键词/帖子不存在 |
| 500 | 服务器错误 |

---

*本契约文档支持舆情监控模块开发。*