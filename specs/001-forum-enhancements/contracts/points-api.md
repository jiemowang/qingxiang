# API Contract: 积分系统

**Module**: Points & Levels (FR-PL-001 ~ FR-PL-010)
**Base Path**: `/api/points`
**Auth**: Header `X-User-Id`

---

## Endpoints

### 1. 获取用户积分信息

**Endpoint**: `GET /api/points/me`

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "total_points": 150,
    "level": 3,
    "level_info": {
      "level": 3,
      "name": "熟练",
      "icon": "level-3.png",
      "min_points": 200,
      "next_level": {
        "level": 4,
        "name": "精通",
        "min_points": 500,
        "points_needed": 350
      }
    },
    "rank": 15
  }
}
```

---

### 2. 获取积分明细

**Endpoint**: `GET /api/points/transactions`

**Query Parameters**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `action_type` | string | 否 | 操作类型筛选 |
| `page` | integer | 否 | 页码 |
| `limit` | integer | 否 | 每页数量 |

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "transactions": [
      {
        "id": 1,
        "action_type": "create_post",
        "points": 5,
        "balance_after": 150,
        "related_type": "post",
        "related_id": 123,
        "notes": "发布帖子获得积分",
        "created_at": "2026-04-18T10:00:00Z"
      },
      {
        "id": 2,
        "action_type": "receive_like",
        "points": 1,
        "balance_after": 151,
        "notes": "帖子被点赞"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 50
    }
  }
}
```

---

### 3. 获取积分排行榜

**Endpoint**: `GET /api/points/ranking`

**Query Parameters**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `type` | string | 否 | 排行类型 (total, weekly, monthly) |
| `limit` | integer | 否 | 返回数量 (默认 10) |

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "ranking": [
      {
        "rank": 1,
        "user": {
          "id": 10,
          "username": "张三",
          "avatar": "/uploads/avatars/10.jpg"
        },
        "points": 500,
        "level": 5
      }
    ],
    "my_rank": {
      "rank": 15,
      "points": 150
    }
  }
}
```

---

### 4. 获取等级配置列表

**Endpoint**: `GET /api/points/levels`

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "levels": [
      {
        "level": 1,
        "name": "新手",
        "min_points": 0,
        "icon": "level-1.png"
      },
      {
        "level": 2,
        "name": "见习",
        "min_points": 50,
        "icon": "level-2.png"
      }
    ]
  }
}
```

---

### 5. 获取积分规则 (管理员)

**Endpoint**: `GET /api/points/rules`

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "rules": [
      {
        "action_type": "create_post",
        "points": 5,
        "daily_limit": 20,
        "description": "发布帖子获得积分",
        "is_enabled": true
      }
    ]
  }
}
```

---

### 6. 更新积分规则 (管理员)

**Endpoint**: `PUT /api/points/rules/:action_type`

**Request Body**:
```json
{
  "points": 10,
  "daily_limit": 30,
  "is_enabled": true
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "message": "积分规则已更新"
}
```

---

### 7. 管理员调整用户积分

**Endpoint**: `POST /api/points/adjust` (管理员)

**Request Body**:
```json
{
  "user_id": 10,
  "points": 50,
  "notes": "活动奖励"
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "message": "积分已调整",
  "data": {
    "new_balance": 200,
    "new_level": 4
  }
}
```

---

### 8. 获取今日积分统计

**Endpoint**: `GET /api/points/today`

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "earned_today": 15,
    "limits": {
      "create_post": { "earned": 10, "limit": 20 },
      "create_comment": { "earned": 5, "limit": 30 },
      "receive_like": { "earned": 0, "limit": 50 }
    }
  }
}
```

---

## 积分触发规则

| 操作 | 触发时机 | 积分 | 每日上限 |
|------|----------|------|----------|
| 发帖 | 帖子创建成功 | 5 | 20 |
| 评论 | 评论创建成功 | 2 | 30 |
| 被点赞 | 帖子/评论被点赞 | 1 | 50 |
| 精华帖 | 帖子被标记精华 | 20 | 无 |
| 删帖 | 帖子被删除 | -5 | - |

---

## 升级逻辑

```javascript
function calculateLevel(points) {
  const levels = [
    { level: 1, min: 0 },
    { level: 2, min: 50 },
    { level: 3, min: 200 },
    { level: 4, min: 500 },
    { level: 5, min: 1000 },
    { level: 6, min: 2000 },
    { level: 7, min: 5000 }
  ];
  for (let i = levels.length - 1; i >= 0; i--) {
    if (points >= levels[i].min) return levels[i].level;
  }
  return 1;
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

*本契约文档支持积分系统模块开发。*