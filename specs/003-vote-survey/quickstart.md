# Quickstart: 投票问卷模块

## 开发指南

### 1. 后端开发

**新增文件**: `backend/src/routes/votes.js`

```javascript
// 基本结构
const express = require('express');
const router = express.Router();
const { db, saveDatabase } = require('../database');

// GET /api/votes - 投票列表
// POST /api/votes - 创建投票
// GET /api/votes/:id - 投票详情
// POST /api/votes/:id/vote - 参与投票
// GET /api/votes/:id/results - 查看结果
// PUT /api/votes/:id - 编辑投票
// DELETE /api/votes/:id - 删除投票
// PUT /api/votes/:id/close - 提前结束
// PUT /api/votes/:id/extend - 延长截止

module.exports = router;
```

**修改文件**: `backend/src/database.js`
- 新增 votes, vote_options, vote_records 表创建
- 新增相关索引

**修改文件**: `backend/src/index.js`
- 注册 votes 路由: `app.use('/api/votes', require('./routes/votes'));`

### 2. 前端开发

**新增文件**:
- `frontend/src/views/VoteList.vue` - 投票列表
- `frontend/src/views/VoteDetail.vue` - 投票详情/参与
- `frontend/src/views/NewVote.vue` - 创建投票
- `frontend/src/views/EditVote.vue` - 编辑投票
- `frontend/src/components/VoteChart.vue` - 图表组件

**修改文件**: `frontend/src/api/index.js`
```javascript
// 新增 voteApi
export const voteApi = {
  getVotes: (params) => axios.get('/votes', { params }),
  getVote: (id) => axios.get(`/votes/${id}`),
  createVote: (data) => axios.post('/votes', data),
  submitVote: (id, optionIds) => axios.post(`/votes/${id}/vote`, { option_ids: optionIds }),
  getResults: (id) => axios.get(`/votes/${id}/results`),
  updateVote: (id, data) => axios.put(`/votes/${id}`, data),
  deleteVote: (id) => axios.delete(`/votes/${id}`),
  closeVote: (id) => axios.put(`/votes/${id}/close`),
  extendVote: (id, deadline) => axios.put(`/votes/${id}/extend`, { deadline }),
  exportVote: (id) => axios.get(`/votes/${id}/export`, { responseType: 'blob' })
};
```

**修改文件**: `frontend/src/router/index.js`
```javascript
// 新增路由
{ path: '/votes', component: VoteList },
{ path: '/votes/new', component: NewVote },
{ path: '/votes/:id', component: VoteDetail },
{ path: '/votes/edit/:id', component: EditVote }
```

### 3. 入口集成

**修改文件**: `frontend/src/views/Home.vue`
- 在导航栏添加"投票"入口链接

### 4. 启动命令

```bash
# 后端
cd backend && npm start

# 前端
cd frontend && npm run dev
```

### 5. 测试流程

1. 登录系统
2. 访问投票列表 `/votes`
3. 创建投票，设置选项
4. 其他用户参与投票
5. 查看结果统计
6. 测试导出功能