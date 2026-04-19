# API Contract: 统计看板

**Module**: Stats Dashboard (FR-ST-001 ~ FR-ST-008)
**Base Path**: `/api/stats`
**Auth**: Header `X-User-Id` (管理员权限)

---

## Endpoints

### 1. 获取核心指标

**Endpoint**: `GET /api/stats/overview`

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "total_users": 100,
    "total_posts": 500,
    "total_comments": 2000,
    "total_likes": 3000,
    "active_users_today": 20,
    "active_users_week": 50,
    "new_posts_today": 10,
    "new_comments_today": 50
  }
}
```

---

### 2. 获取帖子趋势

**Endpoint**: `GET /api/stats/posts/trend`

**Query Parameters**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `range` | string | 否 | 时间范围 (day, week, month, year) |
| `start_date` | string | 否 | 开始日期 |
| `end_date` | string | 否 | 结束日期 |

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "trend": [
      { "date": "2026-04-17", "posts": 10, "comments": 50 },
      { "date": "2026-04-18", "posts": 15, "comments": 60 }
    ],
    "summary": {
      "total_posts": 25,
      "total_comments": 110,
      "avg_posts_per_day": 12.5
    }
  }
}
```

---

### 3. 获取用户活跃趋势

**Endpoint**: `GET /api/stats/users/trend`

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "trend": [
      { "date": "2026-04-17", "active_users": 20, "new_users": 2 },
      { "date": "2026-04-18", "active_users": 25, "new_users": 3 }
    ]
  }
}
```

---

### 4. 获取热门帖子排行

**Endpoint**: `GET /api/stats/posts/popular`

**Query Parameters**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `type` | string | 否 | 排行类型 (views, comments, likes) |
| `limit` | integer | 否 | 返回数量 (默认 10) |
| `range` | string | 否 | 时间范围 |

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "posts": [
      {
        "id": 123,
        "title": "热门帖子标题",
        "author": { "id": 10, "username": "张三" },
        "view_count": 500,
        "comment_count": 50,
        "like_count": 100,
        "created_at": "2026-04-18T10:00:00Z"
      }
    ]
  }
}
```

---

### 5. 获取活跃用户排行

**Endpoint**: `GET /api/stats/users/active`

**Query Parameters**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `type` | string | 否 | 排行类型 (posts, comments, likes_received) |
| `limit` | integer | 否 | 返回数量 |
| `range` | string | 否 | 时间范围 |

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "users": [
      {
        "rank": 1,
        "user": {
          "id": 10,
          "username": "张三",
          "avatar": "/uploads/avatars/10.jpg"
        },
        "posts_count": 20,
        "comments_count": 100,
        "likes_received": 50
      }
    ]
  }
}
```

---

### 6. 获取版块统计

**Endpoint**: `GET /api/stats/categories`

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "categories": [
      {
        "id": 1,
        "name": "技术讨论",
        "posts_count": 100,
        "comments_count": 500,
        "active_users": 30
      }
    ]
  }
}
```

---

### 7. 导出统计数据

**Endpoint**: `GET /api/stats/export`

**Query Parameters**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `format` | string | 否 | 导出格式 (xlsx, csv) |
| `start_date` | string | 否 | 开始日期 |
| `end_date` | string | 否 | 结束日期 |

**Response**: 文件下载

---

### 8. 获取系统健康状态

**Endpoint**: `GET /api/stats/health`

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "database": {
      "status": "healthy",
      "size": "50MB"
    },
    "storage": {
      "status": "healthy",
      "used": "200MB",
      "total": "1GB"
    },
    "pending_reports": 5,
    "pending_sentiment": 10
  }
}
```

---

## 图表数据格式

所有趋势数据支持 Chart.js 格式:

```javascript
{
  labels: ["2026-04-17", "2026-04-18"],
  datasets: [
    {
      label: "帖子数",
      data: [10, 15],
      borderColor: "#42A5F5"
    },
    {
      label: "评论数",
      data: [50, 60],
      borderColor: "#66BB6A"
    }
  ]
}
```

---

## 错误码

| 状态码 | 说明 |
|--------|------|
| 200 | 成功 |
| 400 | 参数错误 |
| 401 | 未登录 |
| 403 | 非管理员 |
| 500 | 服务器错误 |

---

*本契约文档支持统计看板模块开发。*