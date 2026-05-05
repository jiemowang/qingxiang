# Implementation Plan: 投票问卷模块

**Branch**: `003-vote-survey` | **Date**: 2026-04-26 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/003-vote-survey/spec.md`

## Summary

实现投票问卷功能模块，支持用户创建投票（单选/多选）、设置截止时间、匿名选项、查看统计结果（图表展示）、导出Excel数据。集成到现有论坛系统，复用用户认证、通知、附件上传等基础功能。

## Technical Context

**Language/Version**: Node.js 24.x (后端), Vue 3 (前端)
**Primary Dependencies**: Express.js, Vue 3 + Vite, SQLite (sql.js)
**Storage**: SQLite (复用现有数据库)
**Testing**: 手动功能测试
**Target Platform**: Web (PC端为主)
**Project Type**: web-service (前后端分离Web应用)
**Performance Goals**: 50活跃投票, 100并发投票
**Constraints**: API响应 < 200ms, 前端加载 < 5s
**Scale/Scope**: 50+ 投票活动, 100+ 用户参与

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Status | Notes |
|------|--------|-------|
| 复用现有技术栈 | ✅ PASS | 使用已有的 Express + Vue 3 + SQLite |
| 复用认证系统 | ✅ PASS | 使用现有 Header 用户认证 |
| 复用通知系统 | ✅ PASS | 投票通知集成到现有通知模块 |
| 软删除模式 | ✅ PASS | 投票删除使用 deleted_at 软删除 |
| 时间戳统一 | ✅ PASS | 所有表包含 created_at / updated_at |

## Project Structure

### Documentation (this feature)

```text
specs/003-vote-survey/
├── spec.md              # Feature specification
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # API contracts
└── tasks.md             # Phase 2 output (from /speckit.tasks)
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── routes/
│   │   └── votes.js       # NEW - 投票API路由
│   ├── database.js        # MODIFY - 新增投票表
│   └── index.js           # MODIFY - 注册新路由
└── package.json

frontend/
├── src/
│   ├── views/
│   │   ├── VoteList.vue       # NEW - 投票列表
│   │   ├── VoteDetail.vue     # NEW - 投票详情/参与
│   │   ├── NewVote.vue        # NEW - 创建投票
│   │   └── EditVote.vue       # NEW - 编辑投票
│   │   ├── VoteResults.vue    # NEW - 结果统计(可选独立页面)
│   ├── api/
│   │   └── index.js           # MODIFY - 新增voteApi
│   ├── router/
│   │   └── index.js           # MODIFY - 新增投票路由
│   └── components/
│       └── VoteChart.vue      # NEW - 投票图表组件
└── package.json
```

**Structure Decision**: Web application 结构，后端新增 `votes.js` 路由，前端新增 4-5 个投票相关页面组件，复用现有架构模式。

## Complexity Tracking

无 Constitution 违规项需要记录。