# API Contract: 投票问卷模块

**Base Path**: `/api/votes`
**Authentication**: Header `X-User-ID` (复用现有认证)

---

## Endpoints

### 投票列表

**GET** `/api/votes`

获取投票列表，支持分页和筛选。

**Query Parameters**:
| Name | Type | Description |
|------|------|-------------|
| page | int | 页码，默认1 |
| limit | int | 每页数量，默认10 |
| status | string | 状态筛选: 'active', 'closed', 'all' |
| keyword | string | 标题搜索关键词 |

**Response**:
```json
{
  "votes": [
    {
      "id": 1,
      "title": "团建活动地点选择",
      "description": "请选择你偏好的团建地点",
      "vote_type": "single",
      "is_anonymous": false,
      "deadline": "2026-04-30 18:00:00",
      "is_closed": false,
      "author_id": 1,
      "author_name": "管理员",
      "author_avatar": "/default-avatar.png",
      "total_votes": 15,
      "is_voted": true,
      "created_at": "2026-04-26 10:00:00"
    }
  ],
  "total": 5,
  "page": 1,
  "limit": 10
}
```

---

### 创建投票

**POST** `/api/votes`

创建新投票。

**Request Body**:
```json
{
  "title": "团建活动地点选择",
  "description": "请选择你偏好的团建地点",
  "vote_type": "single",
  "max_choices": 1,
  "is_anonymous": false,
  "allow_change": false,
  "deadline": "2026-04-30 18:00:00",
  "options": ["A公园", "B餐厅", "C游乐场"]
}
```

**Response**:
```json
{
  "id": 1,
  "title": "团建活动地点选择",
  "vote_type": "single",
  "options": [
    { "id": 1, "content": "A公园", "vote_count": 0 },
    { "id": 2, "content": "B餐厅", "vote_count": 0 },
    { "id": 3, "content": "C游乐场", "vote_count": 0 }
  ]
}
```

---

### 获取投票详情

**GET** `/api/votes/:id`

获取投票详情，包含选项列表。

**Response**:
```json
{
  "id": 1,
  "title": "团建活动地点选择",
  "description": "请选择你偏好的团建地点",
  "vote_type": "single",
  "max_choices": 1,
  "is_anonymous": false,
  "allow_change": false,
  "deadline": "2026-04-30 18:00:00",
  "is_closed": false,
  "author_id": 1,
  "author_name": "管理员",
  "author_avatar": "/default-avatar.png",
  "options": [
    { "id": 1, "content": "A公园", "vote_count": 5, "percentage": 33.3 },
    { "id": 2, "content": "B餐厅", "vote_count": 8, "percentage": 53.3 },
    { "id": 3, "content": "C游乐场", "vote_count": 2, "percentage": 13.3 }
  ],
  "total_votes": 15,
  "is_voted": true,
  "my_votes": [2],
  "can_vote": true,
  "can_edit": true,
  "created_at": "2026-04-26 10:00:00"
}
```

---

### 参与投票

**POST** `/api/votes/:id/vote`

提交投票。

**Request Body**:
```json
{
  "option_ids": [2]
}
```

**Response**:
```json
{
  "success": true,
  "message": "投票成功"
}
```

**Error Response**:
```json
{
  "error": "投票已截止"
}
```

---

### 获取投票结果

**GET** `/api/votes/:id/results`

获取投票统计结果和投票者名单（实名时）。

**Response**:
```json
{
  "vote": {
    "id": 1,
    "title": "团建活动地点选择",
    "total_votes": 15
  },
  "options": [
    {
      "id": 1,
      "content": "A公园",
      "vote_count": 5,
      "percentage": 33.3,
      "voters": [
        { "id": 3, "nickname": "张三", "avatar": "/default-avatar.png" }
      ]
    }
  ]
}
```

---

### 编辑投票

**PUT** `/api/votes/:id`

编辑投票内容（标题、描述、选项）。

**Request Body**:
```json
{
  "title": "团建活动地点选择（修改版）",
  "description": "更新描述",
  "options": [
    { "id": 1, "content": "A公园" },
    { "id": 2, "content": "B餐厅(推荐)" },
    { "content": "D海边" }
  ]
}
```

---

### 删除投票

**DELETE** `/api/votes/:id`

软删除投票。

**Response**:
```json
{
  "success": true
}
```

---

### 提前结束投票

**PUT** `/api/votes/:id/close`

手动关闭投票。

**Response**:
```json
{
  "success": true,
  "message": "投票已关闭"
}
```

---

### 延长截止时间

**PUT** `/api/votes/:id/extend`

延长投票截止时间。

**Request Body**:
```json
{
  "deadline": "2026-05-05 18:00:00"
}
```

---

### 导出投票数据

**GET** `/api/votes/:id/export`

导出投票结果为CSV。

**Response**:
- Content-Type: `text/csv`
- Content-Disposition: `attachment; filename="vote_1_results.csv"`

**CSV Format**:
```
选项,票数,百分比,投票者
A公园,5,33.3%,张三;李四;王五
B餐厅,8,53.3%,...
C游乐场,2,13.3%,...
```