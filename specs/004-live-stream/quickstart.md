# Quickstart: 直播模块

**Feature**: 004-live-stream
**Date**: 2026-04-26

## 开发环境启动

### 后端

```bash
cd backend
npm install
npm run dev
```

后端服务运行在 `http://localhost:3001`

### 前端

```bash
cd frontend
npm install
npm run dev
```

前端服务运行在 `http://localhost:5173`

---

## 新增依赖

### 后端

```bash
cd backend
npm install socket.io
```

### 前端

```bash
cd frontend
npm install socket.io-client flv.js
```

---

## 快速验证流程

### 1. 创建直播

1. 登录系统（使用已有用户账号）
2. 访问 `/lives/new`
3. 填写标题、简介、开始时间
4. 点击"创建直播"
5. 在 `/lives` 列表查看新创建的直播

### 2. 预约直播

1. 进入直播详情页 `/lives/:id`
2. 点击"预约直播"
3. 查看预约人数增加

### 3. 开始直播

1. 作为创建者进入直播详情页
2. 点击"开始直播"
3. 状态变为"进行中"
4. 播放器开始显示视频流

### 4. 观看直播 + 聊天

1. 其他用户进入直播详情页
2. 观看视频播放
3. 在聊天区发送消息
4. 验证消息实时显示

### 5. 结束直播

1. 创建者点击"结束直播"
2. 状态变为"已结束"
3. 查看是否有录制回放

### 6. 观看回放

1. 进入已结束的直播
2. 点击"观看回放"
3. 播放录制视频

---

## 测试用例清单

| ID | 场景 | 操作 | 预期结果 |
|----|------|------|---------|
| T01 | 创建直播 | 填写完整信息提交 | 成功创建，列表显示 |
| T02 | 创建失败 | 不填标题提交 | 提示"标题不能为空" |
| T03 | 创建失败 | 开始时间设为过去 | 提示"时间不能早于当前" |
| T04 | 预约直播 | 点击预约按钮 | 按钮变为"已预约" |
| T05 | 取消预约 | 点击取消预约 | 恢复可预约状态 |
| T06 | 开始直播 | 创建者点击开始 | 状态变为进行中 |
| T07 | 观看直播 | 进入进行中的直播 | 视频开始播放 |
| T08 | 发送聊天 | 输入消息发送 | 消息显示在聊天区 |
| T09 | 实时聊天 | 多用户同时观看 | 消息实时同步 |
| T10 | 结束直播 | 创建者点击结束 | 状态变为已结束 |
| T11 | 观看回放 | 进入已结束直播 | 显示回放按钮 |
| T12 | 统计查看 | 创建者查看统计 | 显示人数/时长数据 |
| T13 | 权限控制 | 私有直播非授权用户 | 无法进入或看不到 |

---

## 文件清单

### 后端新增文件

| 文件 | 说明 |
|------|------|
| `backend/src/routes/lives.js` | 直播 REST API 路由 |
| `backend/src/socket.js` | WebSocket 服务 |
| `backend/src/database.js` | 新增直播表（修改） |
| `backend/src/index.js` | 新增 Socket.io 初始化（修改） |

### 前端新增文件

| 文件 | 说明 |
|------|------|
| `frontend/src/views/LiveList.vue` | 直播列表页 |
| `frontend/src/views/LiveDetail.vue` | 直播观看页 |
| `frontend/src/views/NewLive.vue` | 创建直播页 |
| `frontend/src/views/EditLive.vue` | 编辑直播页 |
| `frontend/src/views/LiveStats.vue` | 统计页面 |
| `frontend/src/components/VideoPlayer.vue` | 视频播放器组件 |
| `frontend/src/components/LiveChat.vue` | 聊天组件 |
| `frontend/src/stores/live.js` | 直播状态管理 |
| `frontend/src/api/index.js` | 新增 liveApi（修改） |
| `frontend/src/router/index.js` | 新增直播路由（修改） |

---

## 关键代码片段

### Socket.io 服务端初始化

```javascript
const socketIo = require('socket.io');
const io = socketIo(server, { cors: { origin: '*' } });

io.on('connection', (socket) => {
  socket.on('join_live', ({ live_id, user_id }) => {
    socket.join(`live_${live_id}`);
    // 更新观看人数...
  });

  socket.on('send_chat', ({ live_id, content }) => {
    // 保存消息...
    io.to(`live_${live_id}`).emit('chat', message);
  });

  socket.on('disconnect', () => {
    // 用户离开处理...
  });
});
```

### 前端 Socket 连接

```javascript
import { io } from 'socket.io-client';

const socket = io('http://localhost:3001');

socket.emit('join_live', { live_id: 1, user_id: 2 });
socket.on('chat', (msg) => {
  // 添加消息到列表...
});
socket.on('viewer_count', (data) => {
  // 更新观看人数...
});
```

---

## 常见问题

### Q: WebSocket 连接失败？
A: 检查后端 Socket.io 是否正确初始化，确认 CORS 配置。

### Q: 视频无法播放？
A: MVP阶段使用模拟视频，检查 stream_url 是否正确，确保 flv.js 正确加载。

### Q: 聊天消息不实时？
A: 确认 Socket.io room 机制正确，检查 emit/to 使用方式。

### Q: 统计数据不准确？
A: 检查 view_logs 记录逻辑，确保 join/leave 都正确记录。