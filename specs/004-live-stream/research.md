# Research: 直播模块

**Feature**: 004-live-stream
**Date**: 2026-04-26

## 1. WebSocket 技术选型

### Decision: Socket.io

**Rationale**:
- 项目使用 Node.js + Express，Socket.io 是最成熟的 WebSocket 库
- 自动降级支持（WebSocket → HTTP long-polling）
- 内置心跳、重连、房间管理
- Vue 3 有官方支持的客户端库 `socket.io-client`

**Alternatives considered**:
| 方案 | 优点 | 缺点 | 结论 |
|------|------|------|------|
| ws (原生) | 轻量、性能好 | 需手动处理重连、房间 | 适合高并发但开发成本高 |
| Socket.io | 功能完整、文档好 | 略重 | ✅ 选择 |
| SignalR | .NET生态好 | 不适合Node.js | 不适用 |

**Implementation**: 后端使用 `socket.io`，前端使用 `socket.io-client`，聊天消息通过房间（room）机制广播。

---

## 2. 视频播放器技术选型

### Decision: flv.js + HLS.js (双支持)

**Rationale**:
- 直播流通常为 FLV 或 HLS 格式
- flv.js 支持低延迟直播流（HTTP-FLV）
- HLS.js 支持 HLS 格式（兼容性更好）
- 两者都是纯前端实现，无需后端转码

**Alternatives considered**:
| 方案 | 优点 | 缺点 | 结论 |
|------|------|------|------|
| Video.js | 功能全面、UI好 | 直播延迟较高 | 适合回放 |
| flv.js | 低延迟 | 仅支持FLV | ✅ 直播优先 |
| HLS.js | 兼容性好 | 延迟较高 | ✅ 回放/备选 |
| 原生video | 简单 | 不支持流式 | 不适用 |

**Implementation**:
- 直播使用 flv.js 播放 HTTP-FLV 流
- 回放使用 HLS.js 或原生 video 播放录制文件
- 封装统一 VideoPlayer 组件，根据场景切换

---

## 3. 直播服务集成方案

### Decision: 模拟直播 + 接口预留

**Rationale**:
- MVP阶段无真实直播服务接入需求
- 需要预留推流地址、播放地址接口
- 使用静态视频文件模拟直播效果进行测试
- 后续可对接腾讯云/阿里云直播服务

**Alternatives considered**:
| 方案 | 优点 | 缺点 | 结论 |
|------|------|------|------|
| 真实接入 | 功能完整 | 需账号、费用高 | 后续迭代 |
| 模拟方案 | 快速开发 | 非真实场景 | ✅ MVP阶段 |
| WebRTC | P2P、免费 | 复杂度高 | 不适用 |

**Implementation**:
- 数据库存储推流地址、播放地址字段
- 创建直播时生成模拟播放地址
- 播放器使用示例视频流进行演示
- 接口设计预留对接真实服务的能力

---

## 4. 实时聊天架构设计

### Decision: Socket.io Room + 消息持久化

**Rationale**:
- 每场直播创建一个 Socket.io room
- 消息广播通过 room 实现，隔离不同直播
- 消息同时存入数据库，支持历史查看
- 支持表情发送（前端渲染）

**Implementation details**:
```text
用户加入直播 → socket.join(`live_${liveId}`)
发送消息 → socket.to(`live_${liveId}`).emit('chat', message)
消息持久化 → INSERT INTO live_chats (...)
离开直播 → socket.leave(`live_${liveId}`)
```

**Rate limiting**: 同一用户每秒最多发送5条消息，防止刷屏。

---

## 5. 直播预约提醒机制

### Decision: 定时任务 + 现有通知系统

**Rationale**:
- 复用现有 notifications 表和通知 API
- 后端定时检查即将开始的直播（每分钟）
- 找出开始时间在5分钟内的直播，通知已预约用户

**Implementation**:
- Node.js 定时器 setInterval 每分钟检查
- 查询 `live_reservations` 表获取预约用户
- 插入 `notifications` 表发送提醒

---

## 6. 观看统计实现方案

### Decision: WebSocket 连接计数 + 持久化

**Rationale**:
- 实时在线人数 = 当前 room 内 socket 连接数
- 进入直播时记录（INSERT live_view_logs）
- 离开直播时更新（UPDATE leave_time）
- 统计：峰值人数、累计观看、平均时长

**Implementation**:
- Socket.io room 连接数获取实时人数
- 用户进入时写入 view_logs 表
- 用户离开或断开时更新 leave_time
- 定时计算峰值并更新 live_stats 表

---

## 7. 前端状态管理

### Decision: 复用现有 userStore + 新增 liveStore

**Rationale**:
- 用户状态使用现有 `userStore`
- 直播状态（当前直播、聊天消息）新建 `liveStore`
- 使用 Vue 3 reactive 实现简单状态管理

**Implementation**:
- 新建 `stores/live.js` 存储当前直播信息和聊天列表
- Socket 收到消息时更新 store
- 组件通过 computed 响应式渲染

---

## 8. 数据库表设计确认

### Entities from Spec → Tables:

| Entity | Table | 主要字段 |
|--------|-------|---------|
| LiveStream | lives | id, title, description, start_time, end_time, cover_url, status, permission_type, author_id |
| LiveReservation | live_reservations | id, user_id, live_id, created_at, reminded |
| LiveChat | live_chats | id, user_id, live_id, content, created_at |
| LiveStats | live_stats | id, live_id, peak_viewers, total_viewers, avg_duration |
| LiveRecording | live_recordings | id, live_id, file_url, duration, file_size |
| LiveViewLog | live_view_logs | id, user_id, live_id, join_time, leave_time |

---

## Summary

所有技术决策已确定，无 NEEDS CLARIFICATION 项。进入 Phase 1 设计阶段。