# Implementation Plan: 直播模块

**Branch**: `004-live-stream` | **Date**: 2026-04-26 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/004-live-stream/spec.md`

## Summary

实现企业直播功能模块，支持用户创建直播活动、观看直播、实时聊天互动、预约提醒、录制回放、观看统计。集成到现有论坛系统，复用用户认证、通知、附件上传等基础功能。使用 WebSocket 实现实时聊天，前端使用 flv.js/hls.js 播放器，后端存储直播元数据和统计数据。

## Technical Context

**Language/Version**: Node.js 24.x (后端), Vue 3 (前端)
**Primary Dependencies**: Express.js, Vue 3 + Vite, SQLite (sql.js), Socket.io (WebSocket)
**Storage**: SQLite (复用现有数据库)
**Testing**: 手动功能测试
**Target Platform**: Web (PC端为主)
**Project Type**: web-service (前后端分离Web应用)
**Performance Goals**: 5场直播并发, 200人单场观看, 聊天延迟 < 1s
**Constraints**: 视频加载 < 5s, API响应 < 200ms
**Scale/Scope**: 5+ 并发直播, 200+ 单场观众

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Status | Notes |
|------|--------|-------|
| 复用现有技术栈 | ✅ PASS | 使用已有的 Express + Vue 3 + SQLite |
| 复用认证系统 | ✅ PASS | 使用现有 Header 用户认证 |
| 复用通知系统 | ✅ PASS | 直播提醒集成到现有通知模块 |
| 软删除模式 | ✅ PASS | 直播删除使用 deleted_at 软删除 |
| 时间戳统一 | ✅ PASS | 所有表包含 created_at / updated_at |

## Project Structure

### Documentation (this feature)

```text
specs/004-live-stream/
├── spec.md              # Feature specification
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # API contracts
│   └── api-contract.md  # REST API + WebSocket
└── tasks.md             # Phase 2 output (from /speckit.tasks)
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── routes/
│   │   └── lives.js       # NEW - 直播API路由
│   ├── socket.js          # NEW - WebSocket服务
│   ├── database.js        # MODIFY - 新增直播表
│   └── index.js           # MODIFY - 注册Socket.io
└── package.json           # MODIFY - 新增socket.io依赖

frontend/
├── src/
│   ├── views/
│   │   ├── LiveList.vue       # NEW - 直播列表
│   │   ├── LiveDetail.vue     # NEW - 直播观看页
│   │   ├── NewLive.vue        # NEW - 创建直播
│   │   └── EditLive.vue       # NEW - 编辑直播
│   │   ├── LiveStats.vue      # NEW - 统计页面
│   ├── api/
│   │   └── index.js           # MODIFY - 新增liveApi
│   ├── router/
│   │   └── index.js           # MODIFY - 新增直播路由
│   └── components/
│       ├── VideoPlayer.vue    # NEW - 视频播放器组件
│       └── LiveChat.vue       # NEW - 直播聊天组件
└── package.json               # MODIFY - 新增flv.js依赖
```

**Structure Decision**: Web application 结构，后端新增 `lives.js` 路由和 `socket.js` WebSocket服务，前端新增5个直播相关页面组件和2个核心组件，复用现有架构模式。

## Complexity Tracking

无 Constitution 违规项需要记录。