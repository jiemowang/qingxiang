# Implementation Plan: 论坛模块完善与增强

**Branch**: `001-forum-enhancements` | **Date**: 2026-04-18 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-forum-enhancements/spec.md`

---

## Summary

完善论坛模块未完成功能，实现通知系统、舆情监控、图片上传、帖子举报、积分等级、富文本编辑器、数据统计看板等 7 个子模块，对标腾讯乐享论坛完整能力。

**技术方案**: 基于现有 Vue 3 + Node.js + Express + SQLite 架构扩展，新增数据库表和 API 接口，复用现有认证和数据库模块。

---

## Technical Context

**Language/Version**: JavaScript (Node.js 24.x / Vue 3)
**Primary Dependencies**: Express 4.x, Vue 3, Vite, Axios, sql.js (SQLite)
**Storage**: SQLite (sql.js) - 文件存储，后续可迁移 PostgreSQL
**Testing**: 待配置 (Vitest/Jest 推荐)
**Target Platform**: Web (响应式，支持桌面和移动浏览器)
**Project Type**: web-service (前后端分离 Web 应用)
**Performance Goals**: API 响应 < 200ms (P95)，图片上传 < 5MB
**Constraints**: 无企业微信接入 (后续实现)，积分仅荣誉体系
**Scale/Scope**: 50-500 用户企业，10,000+ 帖子存储

---

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 状态 | 说明 |
|------|------|------|
| **Spec-Driven** | ✅ PASS | 规格文件 spec.md 已完成并澄清 |
| **渐进式迭代** | ✅ PASS | 分 P1/P2/P3 三阶段实现 |
| **向后兼容** | ✅ PASS | 新增表不影响现有数据，数据库可扩展 |
| **文档即代码** | ✅ PASS | 规格和计划文档同步更新 |
| **技术栈稳定** | ✅ PASS | 使用现有成熟技术栈 |
| **性能优先** | ⚠️ CHECK | 需验证图片上传和舆情检测性能 |
| **安全基线** | ⚠️ CHECK | 文件上传需安全验证，防止恶意文件 |
| **软删除优先** | ✅ PASS | 举报、舆情记录使用软删除 |
| **时间戳统一** | ✅ PASS | 新表包含 created_at/updated_at |

**Gate Result**: PASS - 可进入 Phase 0 研究

---

## Project Structure

### Documentation (this feature)

```text
specs/001-forum-enhancements/
├── spec.md              # 功能规格 (已完成)
├── clarifications.md    # 澄清记录 (已完成)
├── plan.md              # 本文件
├── research.md          # Phase 0 研究输出
├── data-model.md        # Phase 1 数据模型
├── quickstart.md        # Phase 1 快速开发指南
├── contracts/           # Phase 1 API 契约
│   ├── notifications-api.md
│   ├── sentiment-api.md
│   ├── reports-api.md
│   ├── attachments-api.md
│   ├── points-api.md
│   └── stats-api.md
└── tasks.md             # Phase 2 任务清单 (待生成)
```

### Source Code (repository root)

**Structure Decision**: Option 2 - Web Application (frontend + backend)

```text
backend/
├── src/
│   ├── routes/
│   │   ├── notifications.js    # [新增] 通知系统 API
│   │   ├── sentiment.js        # [新增] 舆情监控 API
│   │   ├── reports.js          # [新增] 举报管理 API
│   │   ├── attachments.js      # [新增] 文件上传 API
│   │   ├── points.js           # [新增] 积分系统 API
│   │   └── stats.js            # [新增] 统计看板 API
│   │   ├── posts.js            # [修改] 添加图片支持
│   │   └── comments.js         # [修改] 添加图片支持
│   ├── middleware/
│   │   └── upload.js           # [新增] 文件上传中间件
│   ├── utils/
│   │   ├── sentiment.js        # [新增] 舆情检测工具
│   │   ├── points.js           # [新增] 积分计算工具
│   │   └── notification-helper.js # [新增] 通知生成工具
│   └── database.js             # [修改] 新增表结构
│   └── uploads/                # [新增] 文件存储目录
│       └── posts/
│       └── comments/
├── tests/                      # [新增] 测试目录
└── package.json

frontend/
├── src/
│   ├── views/
│   │   ├── Notifications.vue   # [修改] 完善通知页面
│   │   ├── Sentiment.vue       # [新增] 舆情监控页面
│   │   ├── Reports.vue         # [新增] 举报管理页面
│   │   ├── Points.vue          # [新增] 积分中心页面
│   │   ├── Stats.vue           # [新增] 统计看板页面
│   │   ├── NewPost.vue         # [修改] 富文本编辑器
│   │   └── EditPost.vue        # [修改] 富文本编辑器
│   ├── components/
│   │   ├── RichTextEditor.vue  # [新增] 富文本编辑器组件
│   │   ├── ImageUploader.vue   # [新增] 图片上传组件
│   │   ├── PointsBadge.vue     # [新增] 积分徽章组件
│   │   └── ReportButton.vue    # [新增] 举报按钮组件
│   ├── api/
│   │   ├── notifications.js    # [修改] 完善通知 API
│   │   ├── sentiment.js        # [新增] 舆情 API
│   │   ├── reports.js          # [新增] 举报 API
│   │   ├── attachments.js      # [新增] 文件上传 API
│   │   ├── points.js           # [新增] 积分 API
│   │   └── stats.js            # [新增] 统计 API
│   └── stores/
│       └── notifications.js    # [修改] 通知状态管理
│       └── points.js           # [新增] 积分状态管理
├── tests/                      # [新增] 测试目录
└── package.json
```

---

## Complexity Tracking

> 无宪法违规，无需填写此表。

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| N/A | N/A | N/A |

---

## Phase 0: Research

### 研究任务清单

| 任务 | 状态 | 说明 |
|------|------|------|
| 富文本编辑器选型 | 待研究 | TipTap vs Quill vs MDEditor |
| 文件上传安全策略 | 待研究 | 文件类型验证、大小限制、存储路径 |
| 舆情关键词检测算法 | 待研究 | 正则匹配 vs 分词匹配 |
| 积分防刷策略 | 待研究 | 每日上限、异常检测 |
| 前端图片预览方案 | 待研究 | Lightbox vs 内置放大 |

### 已知技术决策

| 决策点 | 已确认方案 | 来源 |
|--------|-----------|------|
| 舆情分析 | 关键词匹配 + 人工审核 | FR-CLAR-001 |
| 企业微信 | 暂不实现 V1 | FR-CLAR-002 |
| 积分消费 | 仅荣誉体系 | FR-CLAR-003 |
| 图片存储 | 本地文件存储 | 现有架构 |
| 数据库 | SQLite (sql.js) | 现有架构 |

---

## Phase 1: Design

### 模块依赖关系

```
┌─────────────────────────────────────────────────────────────┐
│                      P1 核心模块                              │
│  ┌─────────────┐    ┌─────────────┐                          │
│  │ 通知系统    │    │ 舆情监控    │                          │
│  │ (独立)      │    │ (依赖帖子)  │                          │
│  └─────────────┘    └─────────────┘                          │
├─────────────────────────────────────────────────────────────┤
│                      P2 重要模块                              │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐       │
│  │ 图片上传    │───→│ 富文本编辑  │    │ 帖子举报    │       │
│  │ (基础能力)  │    │ (依赖上传)  │    │ (独立)      │       │
│  └─────────────┘    └─────────────┘    └─────────────┘       │
│         │                                                    │
│         ↓                                                    │
│  ┌─────────────┐                                             │
│  │ 积分系统    │                                             │
│  │ (依赖通知)  │                                             │
│  └─────────────┘                                             │
├─────────────────────────────────────────────────────────────┤
│                      P3 增值模块                              │
│  ┌─────────────┐                                             │
│  │ 统计看板    │                                             │
│  │ (依赖所有)  │                                             │
│  └─────────────┘                                             │
└─────────────────────────────────────────────────────────────┘
```

### 实现顺序

1. **P1-A: 通知系统** - 用户互动基础，其他模块依赖
2. **P1-B: 舆情监控** - 管理刚需，独立实现
3. **P2-A: 图片上传** - 基础能力，富文本依赖
4. **P2-B: 富文本编辑器** - 依赖图片上传
5. **P2-C: 帖子举报** - 独立实现
6. **P2-D: 积分系统** - 依赖通知系统触发积分事件
7. **P3: 统计看板** - 依赖所有模块数据

---

## Milestones

| 里程碑 | 目标 | 预计完成 |
|--------|------|----------|
| M1 | P1 通知系统 + 舆情监控完成 | Week 1 |
| M2 | P2 图片上传 + 富文本编辑器完成 | Week 2 |
| M3 | P2 举报 + 积分系统完成 | Week 3 |
| M4 | P3 统计看板 + 集成测试 | Week 4 |

---

## Risk Assessment

| 风险 | 概率 | 影响 | 缓解措施 |
|------|------|------|----------|
| 富文本编辑器兼容性问题 | 中 | 中 | 选择成熟库 (TipTap)，充分测试 |
| 文件存储空间不足 | 低 | 中 | 设置上传限制，定期清理 |
| 舆情关键词误判 | 中 | 中 | 人工审核流程，用户申诉机制 |
| 积分系统并发问题 | 低 | 低 | 事务处理，每日上限防刷 |
| 通知过多打扰用户 | 中 | 低 | 用户可配置通知类型 |

---

*本计划由 `/speckit-plan` 命令生成，下一步执行 `/speckit-tasks` 生成任务清单。*